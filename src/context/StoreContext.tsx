import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  StoreState,
  ReadyPackage,
  BuilderComponent,
  ShippingOption,
  StoreSettings,
  CartItem,
  OrderRecord,
  OrderStatus,
} from '../types/store';
import {
  INITIAL_PACKAGES,
  INITIAL_BUILDER_COMPONENTS,
  INITIAL_SHIPPING_OPTIONS,
  INITIAL_SETTINGS,
} from '../data/initialStoreData';
import { supabase, STORE_TABLE, ORDERS_TABLE, MAIN_STORE_ROW_ID } from '../supabaseClient';

const STORAGE_KEY = 'atara_boutique_store_v2';
const CART_STORAGE_KEY = 'atara_boutique_cart_v1';
const ORDERS_STORAGE_KEY = 'atara_boutique_orders_v1';

export interface CloudNotice {
  type: 'success' | 'error';
  text: string;
}

interface StoreContextValue {
  store: StoreState;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  orders: OrderRecord[];
  newOrdersCount: number;
  isCloudSyncing: boolean;
  cloudNotice: CloudNotice | null;
  clearCloudNotice: () => void;
  addToCart: (item: Omit<CartItem, 'cartItemId'>) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  // Orders Actions
  createOrder: (order: Omit<OrderRecord, 'id' | 'createdAt' | 'status'>) => Promise<OrderRecord>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  refreshOrders: () => Promise<void>;
  // Admin Package Actions
  addPackage: (pkg: Omit<ReadyPackage, 'id'>) => void;
  updatePackage: (pkg: ReadyPackage) => void;
  deletePackage: (id: string) => void;
  // Admin Builder Component Actions
  addBuilderComponent: (comp: Omit<BuilderComponent, 'id'>) => void;
  updateBuilderComponent: (comp: BuilderComponent) => void;
  deleteBuilderComponent: (id: string) => void;
  // Admin Shipping Actions
  addShippingOption: (opt: Omit<ShippingOption, 'id'>) => void;
  updateShippingOption: (opt: ShippingOption) => void;
  deleteShippingOption: (id: string) => void;
  // Admin Settings Actions
  updateSettings: (settings: Partial<StoreSettings>) => void;
  resetStoreToDefaults: () => void;
}

const defaultStoreState: StoreState = {
  packages: INITIAL_PACKAGES,
  builderComponents: INITIAL_BUILDER_COMPONENTS,
  shippingOptions: INITIAL_SHIPPING_OPTIONS,
  settings: INITIAL_SETTINGS,
};

function sanitizeStorePayload(raw: unknown): StoreState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<StoreState>;
  const hasPackages = Array.isArray(candidate.packages) && candidate.packages.length > 0;
  const hasComponents =
    Array.isArray(candidate.builderComponents) && candidate.builderComponents.length > 0;
  const hasShipping =
    Array.isArray(candidate.shippingOptions) && candidate.shippingOptions.length > 0;
  const hasSettings = candidate.settings && typeof candidate.settings === 'object';

  if (!hasPackages && !hasComponents && !hasShipping && !hasSettings) {
    return null;
  }

  return {
    packages: hasPackages ? (candidate.packages as ReadyPackage[]) : INITIAL_PACKAGES,
    builderComponents: hasComponents
      ? (candidate.builderComponents as BuilderComponent[])
      : INITIAL_BUILDER_COMPONENTS,
    shippingOptions: hasShipping
      ? (candidate.shippingOptions as ShippingOption[])
      : INITIAL_SHIPPING_OPTIONS,
    settings: hasSettings
      ? { ...INITIAL_SETTINGS, ...(candidate.settings as Partial<StoreSettings>) }
      : INITIAL_SETTINGS,
  };
}

function extractRowStoreData(row: unknown): StoreState | null {
  if (!row || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  return (
    sanitizeStorePayload(record.data) ||
    sanitizeStorePayload(record.payload) ||
    sanitizeStorePayload(record)
  );
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  if (
    raw === 'new' ||
    raw === 'preparing' ||
    raw === 'ready_or_shipped' ||
    raw === 'completed'
  ) {
    return raw;
  }
  return 'new';
}

function extractOrderRecord(row: unknown): OrderRecord | null {
  if (!row || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  const nested =
    record.data && typeof record.data === 'object'
      ? (record.data as Record<string, unknown>)
      : record;

  const id = String(record.id ?? nested.id ?? '');
  const orderNumber = String(
    nested.orderNumber ?? record.order_number ?? record.orderNumber ?? ''
  );
  const ordererName = String(
    nested.ordererName ?? record.orderer_name ?? record.ordererName ?? ''
  );
  if (!id || !orderNumber) return null;

  const createdAt = String(
    nested.createdAt ?? record.created_at ?? record.createdAt ?? new Date().toISOString()
  );

  const rawItems = nested.items ?? record.items;
  const items: CartItem[] = Array.isArray(rawItems) ? (rawItems as CartItem[]) : [];

  return {
    id,
    orderNumber,
    createdAt,
    status: normalizeOrderStatus(record.status ?? nested.status),
    ordererName,
    ordererPhone: String(
      nested.ordererPhone ?? record.orderer_phone ?? record.ordererPhone ?? ''
    ),
    recipientName: String(
      nested.recipientName ?? record.recipient_name ?? record.recipientName ?? ''
    ) || undefined,
    recipientPhone: String(
      nested.recipientPhone ?? record.recipient_phone ?? record.recipientPhone ?? ''
    ) || undefined,
    shippingName: String(
      nested.shippingName ?? record.shipping_name ?? record.shippingName ?? 'משלוח'
    ),
    shippingDaysText: String(
      nested.shippingDaysText ?? record.shipping_days_text ?? record.shippingDaysText ?? ''
    ),
    shippingPrice: Number(
      nested.shippingPrice ?? record.shipping_price ?? record.shippingPrice ?? 0
    ),
    address: String(nested.address ?? record.address ?? '') || undefined,
    buildingDetails:
      String(
        nested.buildingDetails ?? record.building_details ?? record.buildingDetails ?? ''
      ) || undefined,
    notes: String(nested.notes ?? record.notes ?? '') || undefined,
    paymentMethod:
      (nested.paymentMethod ?? record.payment_method) === 'bit' ? 'bit' : 'card',
    items,
    subtotal: Number(nested.subtotal ?? record.subtotal ?? 0),
    total: Number(nested.total ?? record.total ?? 0),
  };
}

function sortOrdersNewestFirst(list: OrderRecord[]): OrderRecord[] {
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StoreState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = sanitizeStorePayload(JSON.parse(saved));
        if (parsed) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return defaultStoreState;
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        if (Array.isArray(parsed)) {
          return sortOrdersNewestFirst(parsed as OrderRecord[]);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const storeRef = useRef<StoreState>(store);
  storeRef.current = store;

  const ordersRef = useRef<OrderRecord[]>(orders);
  ordersRef.current = orders;

  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<CloudNotice | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        return JSON.parse(savedCart) as CartItem[];
      }
    } catch {
      // ignore
    }
    return [];
  });

  const showCloudNotice = useCallback((notice: CloudNotice) => {
    setCloudNotice(notice);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setCloudNotice(null);
    }, 3600);
  }, []);

  const clearCloudNotice = useCallback(() => {
    setCloudNotice(null);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const fetchOrdersFromCloud = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from(ORDERS_TABLE).select('*');
      if (error) {
        console.warn('Supabase orders fetch error:', error.message);
        return;
      }
      if (Array.isArray(data)) {
        const parsed = data
          .map((row) => extractOrderRecord(row))
          .filter((o): o is OrderRecord => Boolean(o));
        const sorted = sortOrdersNewestFirst(parsed);
        ordersRef.current = sorted;
        setOrders(sorted);
      }
    } catch (err) {
      console.warn('Supabase orders connection error:', err);
    }
  }, []);

  // Load initial store data & orders from Supabase and subscribe to realtime updates
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let isCancelled = false;

    const loadOrSeedStoreData = async () => {
      try {
        const { data, error } = await client
          .from(STORE_TABLE)
          .select('*')
          .eq('id', MAIN_STORE_ROW_ID)
          .maybeSingle();

        if (isCancelled) return;

        if (error) {
          console.warn('Supabase fetch error:', error.message);
          return;
        }

        if (!data) {
          const initialPayload = storeRef.current;
          const { error: seedError } = await client
            .from(STORE_TABLE)
            .upsert({ id: MAIN_STORE_ROW_ID, data: initialPayload }, { onConflict: 'id' });

          if (seedError) {
            console.warn('Supabase seed error:', seedError.message);
          }
          return;
        }

        const cloudState = extractRowStoreData(data);
        if (cloudState) {
          storeRef.current = cloudState;
          setStore(cloudState);
        }
      } catch (err) {
        console.warn('Supabase connection error:', err);
      }
    };

    void loadOrSeedStoreData();
    void fetchOrdersFromCloud();

    const storeChannel = client
      .channel('store_data_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: STORE_TABLE,
          filter: `id=eq.${MAIN_STORE_ROW_ID}`,
        },
        (payload) => {
          const updatedState = extractRowStoreData(payload.new);
          if (updatedState) {
            storeRef.current = updatedState;
            setStore(updatedState);
          }
        }
      )
      .subscribe();

    const ordersChannel = client
      .channel('orders_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: ORDERS_TABLE,
        },
        () => {
          void fetchOrdersFromCloud();
        }
      )
      .subscribe();

    return () => {
      isCancelled = true;
      void client.removeChannel(storeChannel);
      void client.removeChannel(ordersChannel);
    };
  }, [fetchOrdersFromCloud]);

  const persistStoreToCloud = useCallback(
    async (nextState: StoreState) => {
      if (!supabase) return;
      setIsCloudSyncing(true);
      try {
        const { error } = await supabase
          .from(STORE_TABLE)
          .upsert({ id: MAIN_STORE_ROW_ID, data: nextState }, { onConflict: 'id' });

        if (error) {
          console.warn('Supabase save error:', error.message);
          showCloudNotice({
            type: 'error',
            text: 'נשמר מקומית (בדקו חיבור טבלת store_data ב-Supabase)',
          });
        } else {
          showCloudNotice({
            type: 'success',
            text: 'השינויים נשמרו בענן בהצלחה',
          });
        }
      } catch (err) {
        console.warn('Supabase save exception:', err);
        showCloudNotice({
          type: 'error',
          text: 'נשמר מקומית (שגיאת רשת בשמירה לענן)',
        });
      } finally {
        setIsCloudSyncing(false);
      }
    },
    [showCloudNotice]
  );

  const upsertOrderInCloud = useCallback(async (order: OrderRecord): Promise<boolean> => {
    if (!supabase) return false;
    try {
      // Attempt 1: Flexible JSON data column + status + created_at
      const { error: err1 } = await supabase.from(ORDERS_TABLE).upsert(
        {
          id: order.id,
          status: order.status,
          data: order,
          created_at: order.createdAt,
        },
        { onConflict: 'id' }
      );
      if (!err1) return true;

      // Attempt 2: Minimal id + data jsonb schema
      const { error: err2 } = await supabase.from(ORDERS_TABLE).upsert(
        {
          id: order.id,
          data: order,
        },
        { onConflict: 'id' }
      );
      if (!err2) return true;

      // Attempt 3: Flat relational columns schema
      const { error: err3 } = await supabase.from(ORDERS_TABLE).upsert(
        {
          id: order.id,
          order_number: order.orderNumber,
          status: order.status,
          orderer_name: order.ordererName,
          orderer_phone: order.ordererPhone,
          recipient_name: order.recipientName || null,
          recipient_phone: order.recipientPhone || null,
          shipping_name: order.shippingName,
          shipping_days_text: order.shippingDaysText,
          shipping_price: order.shippingPrice,
          address: order.address || null,
          building_details: order.buildingDetails || null,
          notes: order.notes || null,
          payment_method: order.paymentMethod,
          items: order.items,
          subtotal: order.subtotal,
          total: order.total,
          created_at: order.createdAt,
        },
        { onConflict: 'id' }
      );
      if (!err3) return true;

      console.warn('Supabase order upsert error:', err3.message);
      return false;
    } catch (err) {
      console.warn('Supabase order upsert exception:', err);
      return false;
    }
  }, []);

  const createOrder = useCallback(
    async (payload: Omit<OrderRecord, 'id' | 'createdAt' | 'status'>): Promise<OrderRecord> => {
      const newOrder: OrderRecord = {
        ...payload,
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        status: 'new',
      };

      const nextOrders = sortOrdersNewestFirst([newOrder, ...ordersRef.current]);
      ordersRef.current = nextOrders;
      setOrders(nextOrders);

      await upsertOrderInCloud(newOrder);
      return newOrder;
    },
    [upsertOrderInCloud]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (!target) return;

      const updatedOrder: OrderRecord = { ...target, status };
      const nextOrders = ordersRef.current.map((o) => (o.id === orderId ? updatedOrder : o));
      ordersRef.current = nextOrders;
      setOrders(nextOrders);

      setIsCloudSyncing(true);
      const ok = await upsertOrderInCloud(updatedOrder);
      setIsCloudSyncing(false);

      if (ok) {
        showCloudNotice({
          type: 'success',
          text: 'השינויים נשמרו בענן בהצלחה',
        });
      } else {
        showCloudNotice({
          type: 'error',
          text: 'הסטטוס עודכן מקומית (בדקו חיבור טבלת orders ב-Supabase)',
        });
      }
    },
    [upsertOrderInCloud, showCloudNotice]
  );

  const deleteOrder = useCallback(
    async (orderId: string) => {
      const nextOrders = ordersRef.current.filter((o) => o.id !== orderId);
      ordersRef.current = nextOrders;
      setOrders(nextOrders);

      if (!supabase) return;
      setIsCloudSyncing(true);
      try {
        const { error } = await supabase.from(ORDERS_TABLE).delete().eq('id', orderId);
        if (error) {
          console.warn('Supabase order delete error:', error.message);
          showCloudNotice({
            type: 'error',
            text: 'נמחק מקומית (שגיאה במחיקה מ-Supabase)',
          });
        } else {
          showCloudNotice({
            type: 'success',
            text: 'השינויים נשמרו בענן בהצלחה',
          });
        }
      } catch {
        showCloudNotice({
          type: 'error',
          text: 'נמחק מקומית (שגיאת רשת במחיקה)',
        });
      } finally {
        setIsCloudSyncing(false);
      }
    },
    [showCloudNotice]
  );

  const commitStoreChange = useCallback(
    (updater: (prev: StoreState) => StoreState) => {
      const nextState = updater(storeRef.current);
      storeRef.current = nextState;
      setStore(nextState);
      void persistStoreToCloud(nextState);
    },
    [persistStoreToCloud]
  );

  const addToCart = useCallback((item: Omit<CartItem, 'cartItemId'>) => {
    setCart((prev) => {
      if (item.kind === 'ready' && item.readyPackageId) {
        const existing = prev.find(
          (c) => c.kind === 'ready' && c.readyPackageId === item.readyPackageId
        );
        if (existing) {
          return prev.map((c) =>
            c.cartItemId === existing.cartItemId
              ? { ...c, quantity: c.quantity + item.quantity }
              : c
          );
        }
      }
      const newId = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      return [...prev, { ...item, cartItemId: newId }];
    });
  }, []);

  const updateCartQuantity = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const addPackage = useCallback(
    (pkg: Omit<ReadyPackage, 'id'>) => {
      const id = `pkg-${Date.now()}`;
      commitStoreChange((prev) => ({
        ...prev,
        packages: [{ ...pkg, id }, ...prev.packages],
      }));
    },
    [commitStoreChange]
  );

  const updatePackage = useCallback(
    (pkg: ReadyPackage) => {
      commitStoreChange((prev) => ({
        ...prev,
        packages: prev.packages.map((p) => (p.id === pkg.id ? pkg : p)),
      }));
    },
    [commitStoreChange]
  );

  const deletePackage = useCallback(
    (id: string) => {
      commitStoreChange((prev) => ({
        ...prev,
        packages: prev.packages.filter((p) => p.id !== id),
      }));
    },
    [commitStoreChange]
  );

  const addBuilderComponent = useCallback(
    (comp: Omit<BuilderComponent, 'id'>) => {
      const id = `comp-${Date.now()}`;
      commitStoreChange((prev) => ({
        ...prev,
        builderComponents: [...prev.builderComponents, { ...comp, id }],
      }));
    },
    [commitStoreChange]
  );

  const updateBuilderComponent = useCallback(
    (comp: BuilderComponent) => {
      commitStoreChange((prev) => ({
        ...prev,
        builderComponents: prev.builderComponents.map((c) => (c.id === comp.id ? comp : c)),
      }));
    },
    [commitStoreChange]
  );

  const deleteBuilderComponent = useCallback(
    (id: string) => {
      commitStoreChange((prev) => ({
        ...prev,
        builderComponents: prev.builderComponents.filter((c) => c.id !== id),
      }));
    },
    [commitStoreChange]
  );

  const addShippingOption = useCallback(
    (opt: Omit<ShippingOption, 'id'>) => {
      const id = `ship-${Date.now()}`;
      commitStoreChange((prev) => ({
        ...prev,
        shippingOptions: [...prev.shippingOptions, { ...opt, id }],
      }));
    },
    [commitStoreChange]
  );

  const updateShippingOption = useCallback(
    (opt: ShippingOption) => {
      commitStoreChange((prev) => ({
        ...prev,
        shippingOptions: prev.shippingOptions.map((s) => (s.id === opt.id ? opt : s)),
      }));
    },
    [commitStoreChange]
  );

  const deleteShippingOption = useCallback(
    (id: string) => {
      commitStoreChange((prev) => ({
        ...prev,
        shippingOptions: prev.shippingOptions.filter((s) => s.id !== id),
      }));
    },
    [commitStoreChange]
  );

  const updateSettings = useCallback(
    (partial: Partial<StoreSettings>) => {
      commitStoreChange((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
    },
    [commitStoreChange]
  );

  const resetStoreToDefaults = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    commitStoreChange(() => defaultStoreState);
  }, [commitStoreChange]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const newOrdersCount = orders.filter((o) => o.status === 'new').length;

  return (
    <StoreContext.Provider
      value={{
        store,
        cart,
        cartCount,
        cartSubtotal,
        orders,
        newOrdersCount,
        isCloudSyncing,
        cloudNotice,
        clearCloudNotice,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        createOrder,
        updateOrderStatus,
        deleteOrder,
        refreshOrders: fetchOrdersFromCloud,
        addPackage,
        updatePackage,
        deletePackage,
        addBuilderComponent,
        updateBuilderComponent,
        deleteBuilderComponent,
        addShippingOption,
        updateShippingOption,
        deleteShippingOption,
        updateSettings,
        resetStoreToDefaults,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}

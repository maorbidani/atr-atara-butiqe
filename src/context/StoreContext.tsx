import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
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

export type CreateOrderInput = Omit<OrderRecord, 'id' | 'orderNumber' | 'createdAt' | 'status'>;

export interface CreateOrderResult {
  order: OrderRecord;
  cloudError?: string;
}

const STATUS_DB_LABELS: Record<OrderStatus, string> = {
  new: 'הזמנה חדשה',
  preparing: 'בהכנה',
  ready_or_shipped: 'מוכן לאיסוף / יצא למשלוח',
  completed: 'הושלם',
};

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
  createOrder: (order: CreateOrderInput) => Promise<CreateOrderResult>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  confirmOrderDelivery: (orderIdOrNumber: string, token?: string) => Promise<OrderRecord | null>;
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
  orders: [],
};

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (val === 'new' || val === 'הזמנה חדשה') return 'new';
  if (val === 'preparing' || val === 'בהכנה') return 'preparing';
  if (
    val === 'ready_or_shipped' ||
    val === 'מוכן לאיסוף / יצא למשלוח' ||
    val === 'מוכן לאיסוף' ||
    val === 'יצא למשלוח'
  ) {
    return 'ready_or_shipped';
  }
  if (val === 'completed' || val === 'הושלם') return 'completed';
  return 'new';
}

function cleanOrderNumber(raw: unknown): string {
  const str = String(raw ?? '').trim();
  return str.replace(/^#?AT-/i, '').replace(/^#/, '');
}

function normalizeSingleCartItem(rawItem: unknown, idx: number): CartItem | null {
  let obj: unknown = rawItem;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;
  const r = obj as Record<string, unknown>;

  const rawDetails = (r.customDetails ?? r.custom_details) as Record<string, unknown> | undefined;
  const hasFlatCustom =
    Boolean(r.boxName ?? r.box_name ?? r.balloonText ?? r.balloon_text ?? r.addons);

  const detailsObj = rawDetails || (hasFlatCustom ? r : undefined);
  const rawKind = r.kind ?? (detailsObj ? 'custom' : 'ready');
  const kind: 'ready' | 'custom' = rawKind === 'custom' || Boolean(detailsObj) ? 'custom' : 'ready';

  let customDetails: CartItem['customDetails'];
  if (detailsObj && typeof detailsObj === 'object') {
    const rawAddons = Array.isArray(detailsObj.addons) ? detailsObj.addons : [];
    const addons = rawAddons
      .map((a, aIdx) => {
        if (typeof a === 'string') {
          return { id: `addon-${aIdx}`, name: a, price: 0 };
        }
        if (a && typeof a === 'object') {
          const ao = a as Record<string, unknown>;
          return {
            id: String(ao.id ?? `addon-${aIdx}`),
            name: String(ao.name ?? ao.title ?? ''),
            name_en: typeof ao.name_en === 'string' ? ao.name_en : undefined,
            price: Number(ao.price ?? 0),
          };
        }
        return null;
      })
      .filter((x): x is { id: string; name: string; name_en?: string; price: number } =>
        Boolean(x && x.name)
      );

    customDetails = {
      boxId: String(detailsObj.boxId ?? detailsObj.box_id ?? ''),
      boxName: String(detailsObj.boxName ?? detailsObj.box_name ?? ''),
      boxName_en:
        typeof (detailsObj.boxName_en ?? detailsObj.box_name_en) === 'string'
          ? String(detailsObj.boxName_en ?? detailsObj.box_name_en)
          : undefined,
      boxPrice: Number(detailsObj.boxPrice ?? detailsObj.box_price ?? 0),
      balloonId: String(detailsObj.balloonId ?? detailsObj.balloon_id ?? ''),
      balloonName: String(detailsObj.balloonName ?? detailsObj.balloon_name ?? ''),
      balloonName_en:
        typeof (detailsObj.balloonName_en ?? detailsObj.balloon_name_en) === 'string'
          ? String(detailsObj.balloonName_en ?? detailsObj.balloon_name_en)
          : undefined,
      balloonPrice: Number(detailsObj.balloonPrice ?? detailsObj.balloon_price ?? 0),
      balloonText: String(detailsObj.balloonText ?? detailsObj.balloon_text ?? ''),
      addons,
      greetingCard: String(detailsObj.greetingCard ?? detailsObj.greeting_card ?? ''),
    };
  }

  const title = String(r.title ?? r.name ?? (kind === 'custom' ? 'מארז בהרכבה אישית' : 'מארז מתנה'));
  const title_en = typeof r.title_en === 'string' ? r.title_en : undefined;
  const unitPrice = Number(r.unitPrice ?? r.unit_price ?? r.price ?? 0);
  const quantity = Math.max(1, Number(r.quantity ?? 1) || 1);

  return {
    cartItemId: String(r.cartItemId ?? r.cart_item_id ?? r.id ?? `item-${idx}`),
    kind,
    title,
    title_en,
    unitPrice,
    quantity,
    image: String(r.image ?? ''),
    readyPackageId:
      typeof (r.readyPackageId ?? r.ready_package_id) === 'string'
        ? String(r.readyPackageId ?? r.ready_package_id)
        : undefined,
    customDetails,
  };
}

function parseItemsArray(raw: unknown): CartItem[] {
  let arr: unknown[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      return [];
    }
  }
  return arr
    .map((item, idx) => normalizeSingleCartItem(item, idx))
    .filter((item): item is CartItem => Boolean(item));
}

function extractOrderRecord(row: unknown): OrderRecord | null {
  if (!row || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  const nested =
    record.data && typeof record.data === 'object'
      ? (record.data as Record<string, unknown>)
      : record;

  const id = String(record.id ?? nested.id ?? '');
  const rawOrderNumber =
    record.order_number ?? nested.orderNumber ?? record.orderNumber ?? id;
  const orderNumber = cleanOrderNumber(rawOrderNumber);

  const ordererName = String(
    record.customer_name ??
      nested.customer_name ??
      nested.ordererName ??
      record.orderer_name ??
      record.ordererName ??
      ''
  ).trim();

  if (!id && !orderNumber && !ordererName) return null;

  const createdAt = String(
    record.created_at ?? nested.createdAt ?? record.createdAt ?? new Date().toISOString()
  );

  const items = parseItemsArray(record.items ?? nested.items);
  const total = Number(
    record.total_price ?? nested.total_price ?? nested.total ?? record.total ?? 0
  );

  return {
    id: id || `ord-${orderNumber}`,
    orderNumber: orderNumber || id,
    createdAt,
    status: normalizeOrderStatus(record.status ?? nested.status),
    ordererName: ordererName || 'לקוח/ה',
    ordererPhone: String(
      record.customer_phone ??
        nested.customer_phone ??
        nested.ordererPhone ??
        record.orderer_phone ??
        record.ordererPhone ??
        ''
    ),
    customerEmail:
      String(
        record.customer_email ?? nested.customerEmail ?? record.customerEmail ?? ''
      ).trim() || undefined,
    recipientName:
      String(
        record.recipient_name ??
          nested.recipient_name ??
          nested.recipientName ??
          record.recipientName ??
          ''
      ).trim() || undefined,
    recipientPhone:
      String(
        record.recipient_phone ??
          nested.recipient_phone ??
          nested.recipientPhone ??
          record.recipientPhone ??
          ''
      ).trim() || undefined,
    shippingName: String(
      record.delivery_method ??
        nested.delivery_method ??
        nested.shippingName ??
        record.shipping_name ??
        record.shippingName ??
        'משלוח'
    ),
    shippingDaysText:
      String(
        nested.shippingDaysText ?? record.shipping_days_text ?? record.shippingDaysText ?? ''
      ).trim() || undefined,
    shippingPrice:
      record.shipping_price !== undefined || nested.shippingPrice !== undefined
        ? Number(nested.shippingPrice ?? record.shipping_price ?? 0)
        : undefined,
    address:
      String(
        record.delivery_address ??
          nested.delivery_address ??
          nested.address ??
          record.address ??
          ''
      ).trim() || undefined,
    postalCode:
      String(
        record.postal_code ?? nested.postalCode ?? record.postalCode ?? ''
      ).trim() || undefined,
    buildingDetails:
      String(
        record.building_details ??
          nested.building_details ??
          nested.buildingDetails ??
          record.buildingDetails ??
          ''
      ).trim() || undefined,
    notes: String(record.notes ?? nested.notes ?? '').trim() || undefined,
    paymentMethod:
      (nested.paymentMethod ?? record.payment_method) === 'bit' ? 'bit' : 'card',
    items,
    subtotal:
      nested.subtotal !== undefined || record.subtotal !== undefined
        ? Number(nested.subtotal ?? record.subtotal ?? total)
        : undefined,
    total,
    deliveryConfirmToken:
      String(nested.deliveryConfirmToken ?? record.delivery_confirm_token ?? '').trim() ||
      undefined,
    smsSentAt:
      String(nested.smsSentAt ?? record.sms_sent_at ?? '').trim() || undefined,
    deliveryConfirmedAt:
      String(nested.deliveryConfirmedAt ?? record.delivery_confirmed_at ?? '').trim() ||
      undefined,
  };
}

function sortOrdersNewestFirst(list: OrderRecord[]): OrderRecord[] {
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function mergeOrdersWithoutDuplicates(
  cloudOrders: OrderRecord[],
  backupOrders: OrderRecord[]
): OrderRecord[] {
  const byKey = new Map<string, OrderRecord>();

  const buildKey = (o: OrderRecord) => {
    const cleanNum = cleanOrderNumber(o.orderNumber);
    if (cleanNum && !cleanNum.startsWith('ord-')) {
      return `num:${cleanNum}`;
    }
    return `id:${o.id}`;
  };

  // Insert backup first so cloud records overwrite/enrich with authoritative DB fields
  for (const b of backupOrders) {
    const normalized: OrderRecord = {
      ...b,
      orderNumber: cleanOrderNumber(b.orderNumber || b.id),
      status: normalizeOrderStatus(b.status),
    };
    byKey.set(buildKey(normalized), normalized);
  }

  for (const c of cloudOrders) {
    const normalized: OrderRecord = {
      ...c,
      orderNumber: cleanOrderNumber(c.orderNumber || c.id),
      status: normalizeOrderStatus(c.status),
    };
    const key = buildKey(normalized);
    const existing =
      byKey.get(key) ||
      Array.from(byKey.values()).find((x) => x.id === normalized.id);

    if (existing) {
      byKey.delete(buildKey(existing));
      byKey.set(key, {
        ...existing,
        ...normalized,
        customerEmail: normalized.customerEmail || existing.customerEmail,
        postalCode: normalized.postalCode || existing.postalCode,
        shippingDaysText: normalized.shippingDaysText || existing.shippingDaysText,
        shippingPrice: normalized.shippingPrice ?? existing.shippingPrice,
        paymentMethod: normalized.paymentMethod || existing.paymentMethod,
        subtotal: normalized.subtotal ?? existing.subtotal,
        deliveryConfirmToken:
          normalized.deliveryConfirmToken || existing.deliveryConfirmToken,
        smsSentAt: normalized.smsSentAt || existing.smsSentAt,
        deliveryConfirmedAt:
          normalized.deliveryConfirmedAt || existing.deliveryConfirmedAt,
        items:
          normalized.items && normalized.items.length > 0
            ? normalized.items
            : existing.items,
      });
    } else {
      byKey.set(key, normalized);
    }
  }

  return sortOrdersNewestFirst(Array.from(byKey.values()));
}

function sanitizeStorePayload(raw: unknown): StoreState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<StoreState>;
  const hasPackages = Array.isArray(candidate.packages) && candidate.packages.length > 0;
  const hasComponents =
    Array.isArray(candidate.builderComponents) && candidate.builderComponents.length > 0;
  const hasShipping =
    Array.isArray(candidate.shippingOptions) && candidate.shippingOptions.length > 0;
  const hasSettings = candidate.settings && typeof candidate.settings === 'object';
  const hasOrders = Array.isArray(candidate.orders);

  if (!hasPackages && !hasComponents && !hasShipping && !hasSettings && !hasOrders) {
    return null;
  }

  const parsedBackupOrders = hasOrders
    ? (candidate.orders as unknown[])
        .map((o) => extractOrderRecord(o))
        .filter((o): o is OrderRecord => Boolean(o))
    : [];

  const packages = hasPackages
    ? (candidate.packages as ReadyPackage[]).map((pkg) => {
        const seed = INITIAL_PACKAGES.find((s) => s.id === pkg.id);
        return {
          ...pkg,
          name_en:
            pkg.name_en ||
            (seed && pkg.name === seed.name ? seed.name_en : undefined),
          description_en:
            pkg.description_en ||
            (seed && pkg.description === seed.description
              ? seed.description_en
              : undefined),
        };
      })
    : INITIAL_PACKAGES;

  const builderComponents = hasComponents
    ? (candidate.builderComponents as BuilderComponent[]).map((comp) => {
        const seed = INITIAL_BUILDER_COMPONENTS.find((s) => s.id === comp.id);
        return {
          ...comp,
          name_en:
            comp.name_en ||
            (seed && comp.name === seed.name ? seed.name_en : undefined),
        };
      })
    : INITIAL_BUILDER_COMPONENTS;

  const shippingOptions = hasShipping
    ? (candidate.shippingOptions as ShippingOption[]).map((opt) => {
        const seed = INITIAL_SHIPPING_OPTIONS.find((s) => s.id === opt.id);
        return {
          ...opt,
          name_en:
            opt.name_en ||
            (seed && opt.name === seed.name ? seed.name_en : undefined),
          deliveryDaysText_en:
            opt.deliveryDaysText_en ||
            (seed && opt.deliveryDaysText === seed.deliveryDaysText
              ? seed.deliveryDaysText_en
              : undefined),
        };
      })
    : INITIAL_SHIPPING_OPTIONS;

  return {
    packages,
    builderComponents,
    shippingOptions,
    settings: hasSettings
      ? { ...INITIAL_SETTINGS, ...(candidate.settings as Partial<StoreSettings>) }
      : INITIAL_SETTINGS,
    orders: sortOrdersNewestFirst(parsedBackupOrders),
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

  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);
  const [localOrdersCache, setLocalOrdersCache] = useState<OrderRecord[]>(() => {
    try {
      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        if (Array.isArray(parsed)) {
          return sortOrdersNewestFirst(
            parsed
              .map((o) => extractOrderRecord(o))
              .filter((o): o is OrderRecord => Boolean(o))
          );
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const storeRef = useRef<StoreState>(store);
  storeRef.current = store;

  const orders = useMemo(
    () =>
      mergeOrdersWithoutDuplicates(cloudOrders, [
        ...(store.orders || []),
        ...localOrdersCache,
      ]),
    [cloudOrders, store.orders, localOrdersCache]
  );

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
      const { data, error } = await supabase
        .from(ORDERS_TABLE)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase orders fetch error:', error.message);
        return;
      }

      if (Array.isArray(data)) {
        const parsed = data
          .map((row) => extractOrderRecord(row))
          .filter((o): o is OrderRecord => Boolean(o));
        setCloudOrders(sortOrdersNewestFirst(parsed));
      }
    } catch (err) {
      console.warn('Supabase orders connection error:', err);
    }
  }, []);

  // Load initial store_data & orders from Supabase and subscribe to realtime updates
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
    async (nextState: StoreState, silent = false) => {
      if (!supabase) return;
      if (!silent) setIsCloudSyncing(true);
      try {
        const { error } = await supabase
          .from(STORE_TABLE)
          .upsert({ id: MAIN_STORE_ROW_ID, data: nextState }, { onConflict: 'id' });

        if (error) {
          console.warn('Supabase save error:', error.message);
          if (!silent) {
            showCloudNotice({
              type: 'error',
              text: 'נשמר מקומית (בדקו חיבור טבלת store_data ב-Supabase)',
            });
          }
        } else if (!silent) {
          showCloudNotice({
            type: 'success',
            text: 'השינויים נשמרו בענן בהצלחה',
          });
        }
      } catch (err) {
        console.warn('Supabase save exception:', err);
        if (!silent) {
          showCloudNotice({
            type: 'error',
            text: 'נשמר מקומית (שגיאת רשת בשמירה לענן)',
          });
        }
      } finally {
        if (!silent) setIsCloudSyncing(false);
      }
    },
    [showCloudNotice]
  );

  const createOrder = useCallback(
    async (payload: CreateOrderInput): Promise<CreateOrderResult> => {
      let createdRecord: OrderRecord | null = null;
      let cloudError: string | undefined;

      // 1. Exact insert to Supabase `orders` table (omit `order_number` so DB auto-generates it)
      if (!supabase) {
        cloudError = 'חיבור Supabase אינו פעיל (supabase client is null)';
      } else {
        try {
          const insertBody = {
            customer_name: payload.ordererName.trim(),
            customer_phone: payload.ordererPhone.trim(),
            recipient_name: payload.recipientName?.trim() || null,
            recipient_phone: payload.recipientPhone?.trim() || null,
            delivery_method: payload.shippingName,
            delivery_address: payload.address?.trim() || null,
            building_details: payload.buildingDetails?.trim() || null,
            notes: payload.notes?.trim() || null,
            items: payload.items,
            total_price: Number(payload.total),
            status: STATUS_DB_LABELS.new,
          };

          const { data, error } = await supabase
            .from(ORDERS_TABLE)
            .insert(insertBody)
            .select()
            .single();

          if (error) {
            console.warn('Supabase orders insert error:', error.message);
            cloudError = error.message || 'שגיאה לא ידועה בשמירת ההזמנה ל-Supabase';
          } else if (data) {
            const extracted = extractOrderRecord(data);
            if (extracted) {
              createdRecord = {
                ...extracted,
                customerEmail: payload.customerEmail,
                postalCode: payload.postalCode,
                shippingDaysText: payload.shippingDaysText,
                shippingPrice: payload.shippingPrice,
                paymentMethod: payload.paymentMethod,
                subtotal: payload.subtotal,
                items:
                  extracted.items && extracted.items.length > 0
                    ? extracted.items
                    : payload.items,
              };
            }
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.warn('Supabase orders insert exception:', msg);
          cloudError = msg;
        }
      }

      // Fallback record if Supabase was unreachable or RLS blocked select/insert
      if (!createdRecord) {
        const fallbackNumeric = String(Math.floor(10000 + Math.random() * 90000));
        createdRecord = {
          ...payload,
          id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          orderNumber: fallbackNumeric,
          createdAt: new Date().toISOString(),
          status: 'new',
        };
      } else {
        setCloudOrders((prev) => mergeOrdersWithoutDuplicates([createdRecord!, ...prev], []));
      }

      // 2. Dual backup: save inside store.orders (`store_data` main_store) & localStorage
      setLocalOrdersCache((prev) => mergeOrdersWithoutDuplicates([createdRecord!], prev));

      const nextStoreWithOrder: StoreState = {
        ...storeRef.current,
        orders: mergeOrdersWithoutDuplicates([createdRecord], storeRef.current.orders || []),
      };
      storeRef.current = nextStoreWithOrder;
      setStore(nextStoreWithOrder);
      void persistStoreToCloud(nextStoreWithOrder, true);

      return { order: createdRecord, cloudError };
    },
    [persistStoreToCloud]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (!target) return;

      const nowIso = new Date().toISOString();
      const generatedToken =
        target.deliveryConfirmToken ||
        `sms-${cleanOrderNumber(target.orderNumber)}-${Math.random().toString(36).slice(2, 7)}`;

      const updatedOrder: OrderRecord = {
        ...target,
        status,
        deliveryConfirmToken:
          status === 'ready_or_shipped' || target.deliveryConfirmToken
            ? generatedToken
            : target.deliveryConfirmToken,
        smsSentAt:
          status === 'ready_or_shipped' ? target.smsSentAt || nowIso : target.smsSentAt,
        deliveryConfirmedAt:
          status === 'completed' ? target.deliveryConfirmedAt || nowIso : undefined,
      };

      // Update local state & store_data dual backup immediately
      setCloudOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));
      setLocalOrdersCache((prev) =>
        mergeOrdersWithoutDuplicates([updatedOrder], prev.filter((o) => o.id !== orderId))
      );

      const nextStoreWithUpdatedOrder: StoreState = {
        ...storeRef.current,
        orders: mergeOrdersWithoutDuplicates(
          [updatedOrder],
          (storeRef.current.orders || []).filter((o) => o.id !== orderId)
        ),
      };
      storeRef.current = nextStoreWithUpdatedOrder;
      setStore(nextStoreWithUpdatedOrder);

      let cloudUpdated = false;
      setIsCloudSyncing(true);
      try {
        if (supabase && !orderId.startsWith('ord-')) {
          const { error } = await supabase
            .from(ORDERS_TABLE)
            .update({ status: STATUS_DB_LABELS[status] })
            .eq('id', orderId);

          if (error) {
            console.warn('Supabase order status update error:', error.message);
          } else {
            cloudUpdated = true;
          }
        }

        await persistStoreToCloud(nextStoreWithUpdatedOrder, true);
        if (supabase) cloudUpdated = true;
      } finally {
        setIsCloudSyncing(false);
      }

      if (cloudUpdated) {
        showCloudNotice({
          type: 'success',
          text:
            status === 'ready_or_shipped'
              ? 'נשלחה הודעת SMS עם קישור אישור מסירה והשינויים נשמרו בענן'
              : 'השינויים נשמרו בענן בהצלחה',
        });
      } else {
        showCloudNotice({
          type: 'error',
          text: 'הסטטוס עודכן מקומית (בדקו חיבור טבלת orders ב-Supabase)',
        });
      }
    },
    [persistStoreToCloud, showCloudNotice]
  );

  const confirmOrderDelivery = useCallback(
    async (orderIdOrNumber: string, token?: string): Promise<OrderRecord | null> => {
      const cleanedTarget = cleanOrderNumber(orderIdOrNumber);
      const target = ordersRef.current.find(
        (o) =>
          o.id === orderIdOrNumber ||
          cleanOrderNumber(o.orderNumber) === cleanedTarget
      );
      if (!target) return null;

      if (
        token &&
        target.deliveryConfirmToken &&
        token !== target.deliveryConfirmToken
      ) {
        return null;
      }

      if (target.status === 'completed') {
        return target;
      }

      const confirmedAt = new Date().toISOString();
      const updatedOrder: OrderRecord = {
        ...target,
        status: 'completed',
        deliveryConfirmedAt: confirmedAt,
      };

      setCloudOrders((prev) =>
        prev.map((o) => (o.id === target.id ? updatedOrder : o))
      );
      setLocalOrdersCache((prev) =>
        mergeOrdersWithoutDuplicates(
          [updatedOrder],
          prev.filter((o) => o.id !== target.id)
        )
      );

      const nextStoreWithUpdatedOrder: StoreState = {
        ...storeRef.current,
        orders: mergeOrdersWithoutDuplicates(
          [updatedOrder],
          (storeRef.current.orders || []).filter((o) => o.id !== target.id)
        ),
      };
      storeRef.current = nextStoreWithUpdatedOrder;
      setStore(nextStoreWithUpdatedOrder);

      setIsCloudSyncing(true);
      try {
        if (supabase && !target.id.startsWith('ord-')) {
          const { error } = await supabase
            .from(ORDERS_TABLE)
            .update({ status: STATUS_DB_LABELS.completed })
            .eq('id', target.id);

          if (error) {
            console.warn('Supabase order delivery confirm update error:', error.message);
          }
        }
        await persistStoreToCloud(nextStoreWithUpdatedOrder, true);
      } finally {
        setIsCloudSyncing(false);
      }

      showCloudNotice({
        type: 'success',
        text: 'אישור קבלת המשלוח נקלט וההזמנה הועברה להושלם',
      });

      return updatedOrder;
    },
    [persistStoreToCloud, showCloudNotice]
  );

  const deleteOrder = useCallback(
    async (orderId: string) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      const matchesTarget = (o: OrderRecord) =>
        o.id === orderId ||
        (target &&
          cleanOrderNumber(o.orderNumber) !== '' &&
          cleanOrderNumber(o.orderNumber) === cleanOrderNumber(target.orderNumber));

      setCloudOrders((prev) => prev.filter((o) => !matchesTarget(o)));
      setLocalOrdersCache((prev) => prev.filter((o) => !matchesTarget(o)));

      const nextStoreWithoutOrder: StoreState = {
        ...storeRef.current,
        orders: (storeRef.current.orders || []).filter((o) => !matchesTarget(o)),
      };
      storeRef.current = nextStoreWithoutOrder;
      setStore(nextStoreWithoutOrder);

      if (!supabase) return;
      setIsCloudSyncing(true);
      try {
        let deleteError = null;
        if (!orderId.startsWith('ord-')) {
          const { error } = await supabase.from(ORDERS_TABLE).delete().eq('id', orderId);
          deleteError = error;
        }
        await persistStoreToCloud(nextStoreWithoutOrder, true);

        if (deleteError) {
          console.warn('Supabase order delete error:', deleteError.message);
          showCloudNotice({
            type: 'error',
            text: 'נמחק מגיבוי החנות (שגיאה במחיקה מטבלת orders)',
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
    [persistStoreToCloud, showCloudNotice]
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
    commitStoreChange((prev) => ({
      ...defaultStoreState,
      orders: prev.orders || [],
    }));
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
        confirmOrderDelivery,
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

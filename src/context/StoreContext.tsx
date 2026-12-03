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
} from '../types/store';
import {
  INITIAL_PACKAGES,
  INITIAL_BUILDER_COMPONENTS,
  INITIAL_SHIPPING_OPTIONS,
  INITIAL_SETTINGS,
} from '../data/initialStoreData';
import { supabase, STORE_TABLE, MAIN_STORE_ROW_ID } from '../supabaseClient';

const STORAGE_KEY = 'atara_boutique_store_v2';
const CART_STORAGE_KEY = 'atara_boutique_cart_v1';

export interface CloudNotice {
  type: 'success' | 'error';
  text: string;
}

interface StoreContextValue {
  store: StoreState;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCloudSyncing: boolean;
  cloudNotice: CloudNotice | null;
  clearCloudNotice: () => void;
  addToCart: (item: Omit<CartItem, 'cartItemId'>) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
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

  const storeRef = useRef<StoreState>(store);
  storeRef.current = store;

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

  // Cache local copy for fast initial load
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

  // Load initial store data from Supabase and subscribe to realtime updates
  useEffect(() => {
    let isCancelled = false;

    const loadOrSeedStoreData = async () => {
      try {
        const { data, error } = await supabase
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
          // Row doesn't exist yet in Supabase -> seed with current/default data
          const initialPayload = storeRef.current;
          const { error: seedError } = await supabase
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

    const channel = supabase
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

    return () => {
      isCancelled = true;
      void supabase.removeChannel(channel);
    };
  }, []);

  const persistToCloud = useCallback(
    async (nextState: StoreState) => {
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

  const commitStoreChange = useCallback(
    (updater: (prev: StoreState) => StoreState) => {
      const nextState = updater(storeRef.current);
      storeRef.current = nextState;
      setStore(nextState);
      void persistToCloud(nextState);
    },
    [persistToCloud]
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

  return (
    <StoreContext.Provider
      value={{
        store,
        cart,
        cartCount,
        cartSubtotal,
        isCloudSyncing,
        cloudNotice,
        clearCloudNotice,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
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

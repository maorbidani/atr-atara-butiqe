import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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

const STORAGE_KEY = 'atara_boutique_store_v2';
const CART_STORAGE_KEY = 'atara_boutique_cart_v1';

interface StoreContextValue {
  store: StoreState;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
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

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StoreState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoreState>;
        return {
          packages: Array.isArray(parsed.packages) && parsed.packages.length > 0 ? parsed.packages : INITIAL_PACKAGES,
          builderComponents:
            Array.isArray(parsed.builderComponents) && parsed.builderComponents.length > 0
              ? parsed.builderComponents
              : INITIAL_BUILDER_COMPONENTS,
          shippingOptions:
            Array.isArray(parsed.shippingOptions) && parsed.shippingOptions.length > 0
              ? parsed.shippingOptions
              : INITIAL_SHIPPING_OPTIONS,
          settings: parsed.settings ? { ...INITIAL_SETTINGS, ...parsed.settings } : INITIAL_SETTINGS,
        };
      }
    } catch {
      // ignore storage errors
    }
    return defaultStoreState;
  });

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

  const addToCart = useCallback((item: Omit<CartItem, 'cartItemId'>) => {
    setCart((prev) => {
      if (item.kind === 'ready' && item.readyPackageId) {
        const existing = prev.find((c) => c.kind === 'ready' && c.readyPackageId === item.readyPackageId);
        if (existing) {
          return prev.map((c) =>
            c.cartItemId === existing.cartItemId ? { ...c, quantity: c.quantity + item.quantity } : c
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

  const addPackage = useCallback((pkg: Omit<ReadyPackage, 'id'>) => {
    const id = `pkg-${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      packages: [{ ...pkg, id }, ...prev.packages],
    }));
  }, []);

  const updatePackage = useCallback((pkg: ReadyPackage) => {
    setStore((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === pkg.id ? pkg : p)),
    }));
  }, []);

  const deletePackage = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== id),
    }));
  }, []);

  const addBuilderComponent = useCallback((comp: Omit<BuilderComponent, 'id'>) => {
    const id = `comp-${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      builderComponents: [...prev.builderComponents, { ...comp, id }],
    }));
  }, []);

  const updateBuilderComponent = useCallback((comp: BuilderComponent) => {
    setStore((prev) => ({
      ...prev,
      builderComponents: prev.builderComponents.map((c) => (c.id === comp.id ? comp : c)),
    }));
  }, []);

  const deleteBuilderComponent = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      builderComponents: prev.builderComponents.filter((c) => c.id !== id),
    }));
  }, []);

  const addShippingOption = useCallback((opt: Omit<ShippingOption, 'id'>) => {
    const id = `ship-${Date.now()}`;
    setStore((prev) => ({
      ...prev,
      shippingOptions: [...prev.shippingOptions, { ...opt, id }],
    }));
  }, []);

  const updateShippingOption = useCallback((opt: ShippingOption) => {
    setStore((prev) => ({
      ...prev,
      shippingOptions: prev.shippingOptions.map((s) => (s.id === opt.id ? opt : s)),
    }));
  }, []);

  const deleteShippingOption = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      shippingOptions: prev.shippingOptions.filter((s) => s.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<StoreSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const resetStoreToDefaults = useCallback(() => {
    setStore(defaultStoreState);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        store,
        cart,
        cartCount,
        cartSubtotal,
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

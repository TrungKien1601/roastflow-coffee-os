'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Branch,
  BranchStockFlags,
  Category,
  CurrencyCode,
  Locale,
  ModifierGroup,
  Order,
  PickupSlot,
  Product,
  RealtimeEventPayload,
  Tenant,
  Voucher,
} from '@roastflow/shared';
import { api } from '@/lib/api';
import { playBaristaChime } from '@/lib/sound';

export interface CartLine {
  key: string;
  productId: string;
  quantity: number;
  selectedOptionIds: string[];
  note: string;
}

interface ToastItem {
  id: string;
  message: string;
}

interface AppContextValue {
  loading: boolean;
  error: string | null;
  tenant: Tenant | null;
  branches: Branch[];
  activeBranch: Branch | null;
  categories: Category[];
  products: Product[];
  modifierGroups: ModifierGroup[];
  stockFlags: BranchStockFlags | null;
  pickupSlots: PickupSlot[];
  vouchers: Voucher[];
  orders: Order[];
  locale: Locale;
  currency: CurrencyCode;
  soundEnabled: boolean;
  cart: CartLine[];
  cartCount: number;
  cartOpen: boolean;
  builderProduct: Product | null;
  lastOrder: Order | null;
  setLocale: (loc: Locale) => void;
  setCurrency: (cur: CurrencyCode) => void;
  setBranchId: (id: string) => Promise<void>;
  setSoundEnabled: (v: boolean) => void;
  setCartOpen: (open: boolean) => void;
  setBuilderProduct: (p: Product | null) => void;
  setLastOrder: (o: Order | null) => void;
  addToCart: (productId: string, selectedOptionIds: string[], quantity: number, note?: string) => void;
  updateCartQty: (key: string, delta: number) => void;
  clearCart: () => void;
  refreshAll: (branchId?: string) => Promise<void>;
  notify: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_STORAGE_KEY = 'roastflow_cart_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [stockFlags, setStockFlags] = useState<BranchStockFlags | null>(null);
  const [pickupSlots, setPickupSlots] = useState<PickupSlot[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [locale, setLocale] = useState<Locale>('en');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [builderProduct, setBuilderProduct] = useState<Product | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const branchRef = useRef<string | undefined>(undefined);
  const soundRef = useRef(true);
  soundRef.current = soundEnabled;

  const notify = useCallback((message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const applyThemeTokens = useCallback((t: Tenant) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement.style;
    root.setProperty('--brand-primary', t.themeConfig.primaryHex);
    root.setProperty('--brand-primary-hover', t.themeConfig.primaryHoverHex);
    root.setProperty('--brand-surface', t.themeConfig.surfaceHex);
    root.setProperty('--brand-surface-alt', t.themeConfig.surfaceAltHex);
    root.setProperty('--brand-accent', t.themeConfig.accentHex);
    root.setProperty('--brand-ink', t.themeConfig.inkHex);
    root.setProperty('--brand-radius', `${t.themeConfig.borderRadiusPx}px`);
  }, []);

  const refreshAll = useCallback(
    async (branchId?: string) => {
      try {
        const target = branchId ?? branchRef.current;
        const [boot, ordersRes] = await Promise.all([
          api.bootstrap(target),
          api.listOrders('all'),
        ]);
        branchRef.current = boot.activeBranch.id;
        setTenant(boot.tenant);
        setBranches(boot.branches);
        setActiveBranch(boot.activeBranch);
        setCategories(boot.categories);
        setProducts(boot.products);
        setModifierGroups(boot.modifierGroups);
        setStockFlags(boot.stockFlags);
        setPickupSlots(boot.pickupSlots);
        setVouchers(boot.vouchers);
        setOrders(ordersRes.orders);
        setLastOrder((prev) => {
          if (!prev) return null;
          return ordersRes.orders.find((o) => o.id === prev.id) ?? prev;
        });
        applyThemeTokens(boot.tenant);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach RoastFlow API');
      } finally {
        setLoading(false);
      }
    },
    [applyThemeTokens]
  );

  // Hydrate cart from localStorage once on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) setCart(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Live SSE Subscription for orders, 86'd stock, pickup slots, and white-label themes
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events');
      es.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data) as RealtimeEventPayload;
          if (payload.type === 'order.created') {
            const incoming = payload.data as Order;
            setOrders((prev) => {
              if (prev.some((o) => o.id === incoming.id)) return prev;
              return [incoming, ...prev];
            });
            if (soundRef.current) {
              playBaristaChime();
            }
          } else if (payload.type === 'order.updated') {
            const updated = payload.data as Order;
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
            setLastOrder((prev) => (prev && prev.id === updated.id ? updated : prev));
          } else if (
            payload.type === 'stock.updated' ||
            payload.type === 'slot.updated' ||
            payload.type === 'demo.reset'
          ) {
            void refreshAll(branchRef.current);
          } else if (payload.type === 'tenant.updated') {
            const nextTenant = payload.data as Tenant;
            setTenant(nextTenant);
            setCurrency(nextTenant.currency);
            setLocale(nextTenant.defaultLocale);
            applyThemeTokens(nextTenant);
          }
        } catch {
          // ignore malformed event frames
        }
      };
    } catch {
      // ignore SSE errors
    }
    return () => {
      es?.close();
    };
  }, [applyThemeTokens, refreshAll]);

  const setBranchId = useCallback(
    async (id: string) => {
      branchRef.current = id;
      await refreshAll(id);
    },
    [refreshAll]
  );

  const addToCart = useCallback(
    (productId: string, selectedOptionIds: string[], quantity: number, note = '') => {
      const sortedOpts = [...selectedOptionIds].sort();
      const trimmedNote = note.trim();
      const key = `${productId}::${sortedOpts.join(',')}::${trimmedNote}`;
      setCart((prev) => {
        const existing = prev.find((l) => l.key === key);
        if (existing) {
          return prev.map((l) =>
            l.key === key ? { ...l, quantity: l.quantity + quantity } : l
          );
        }
        return [...prev, { key, productId, quantity, selectedOptionIds: sortedOpts, note: trimmedNote }];
      });
    },
    []
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + delta } : line
        )
        .filter((line) => line.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(
    () => cart.reduce((sum, line) => sum + line.quantity, 0),
    [cart]
  );

  const value: AppContextValue = {
    loading,
    error,
    tenant,
    branches,
    activeBranch,
    categories,
    products,
    modifierGroups,
    stockFlags,
    pickupSlots,
    vouchers,
    orders,
    locale,
    currency,
    soundEnabled,
    cart,
    cartCount,
    cartOpen,
    builderProduct,
    lastOrder,
    setLocale,
    setCurrency,
    setBranchId,
    setSoundEnabled,
    setCartOpen,
    setBuilderProduct,
    setLastOrder,
    addToCart,
    updateCartQty,
    clearCart,
    refreshAll,
    notify,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className="toast">
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

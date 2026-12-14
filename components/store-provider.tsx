"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { type Product, type SortOption } from "@/lib/products";
import {
  loadRecentOrders,
  MAX_RECENT_ORDERS,
  saveRecentOrders,
  type OrderConfirmation,
} from "@/lib/orders";
import { toStorefrontProduct } from "@/lib/product-repository";
import { useProducts } from "@/components/product-provider";
import { CATALOG_PRODUCTS } from "@/lib/catalog";

const STORAGE_KEY = "bilal-mega-store-cart";

type CartItem = {
  productId: string;
  quantity: number;
};

export type CartLine = CartItem & { product: Product };

type StoreContextValue = {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  search: string;
  setSearch: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  sort: SortOption;
  setSort: (value: SortOption) => void;
  toast: string | null;
  notify: (message: string) => void;
  recentOrders: OrderConfirmation[];
  rememberOrder: (order: OrderConfirmation) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((entry): CartItem[] => {
      if (typeof entry !== "object" || entry === null) return [];
      const candidate = entry as Record<string, unknown>;
      if (
        typeof candidate.productId !== "string" ||
        typeof candidate.quantity !== "number" ||
        !Number.isFinite(candidate.quantity)
      ) {
        return [];
      }
      return [
        {
          productId: candidate.productId,
          quantity: Math.min(Math.max(Math.floor(candidate.quantity), 1), 20),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { products } = useProducts();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortOption>("featured");
  const [toast, setToast] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderConfirmation[]>([]);

  useEffect(() => {
    setItems(readStoredCart());
    setRecentOrders(loadRecentOrders());
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (!hasLoaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hasLoaded]);

  useEffect(() => {
    if (!hasLoaded) return;
    saveRecentOrders(recentOrders);
  }, [recentOrders, hasLoaded]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!isCartOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCartOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen]);

  const notify = useCallback((message: string) => setToast(message), []);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (!product.inStock) return;
      setItems((previous) => {
        const existing = previous.find((item) => item.productId === product.id);
        if (existing) {
          return previous.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: Math.min(item.quantity + quantity, 20) }
              : item,
          );
        }
        return [...previous, { productId: product.id, quantity }];
      });
      notify(`${product.name} added to your cart`);
    },
    [notify],
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((previous) =>
      quantity <= 0
        ? previous.filter((item) => item.productId !== productId)
        : previous.map((item) =>
            item.productId === productId
              ? { ...item, quantity: Math.min(quantity, 20) }
              : item,
          ),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((previous) =>
      previous.filter((item) => item.productId !== productId),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const rememberOrder = useCallback((order: OrderConfirmation) => {
    setRecentOrders((previous) =>
      [order, ...previous.filter((existing) => existing.orderId !== order.orderId)].slice(
        0,
        MAX_RECENT_ORDERS,
      ),
    );
  }, []);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    // Static catalog products (category store pages).
    for (const product of CATALOG_PRODUCTS) map.set(product.id, product);
    // DB-backed storefront products override when IDs match.
    for (const product of products) map.set(product.id, toStorefrontProduct(product));
    return map;
  }, [products]);

  const value = useMemo<StoreContextValue>(() => {
    const lines: CartLine[] = items.flatMap((item) => {
      const product = productById.get(item.productId);
      return product ? [{ ...item, product }] : [];
    });

    return {
      items: lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: lines.reduce(
        (sum, line) => sum + line.product.price * line.quantity,
        0,
      ),
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      search,
      setSearch,
      category,
      setCategory,
      sort,
      setSort,
      toast,
      notify,
      recentOrders,
      rememberOrder,
    };
  }, [
    items,
    isCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    productById,
    search,
    category,
    sort,
    toast,
    notify,
    recentOrders,
    rememberOrder,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return context;
}

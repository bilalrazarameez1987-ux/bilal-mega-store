"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { postJson, requestJson } from "@/lib/api-client";
import { readErrorMessage } from "@/lib/http-error";
import {
  createEmptyProduct,
  normalizeProduct,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";

type ProductContextValue = {
  products: AdminProduct[];
  categories: string[];
  loading: boolean;
  error: string | null;
  isMutating: boolean;
  refresh: () => Promise<void>;
  addProduct: (input: ProductInput) => Promise<AdminProduct>;
  updateProduct: (id: string, patch: Partial<ProductInput>) => Promise<AdminProduct>;
  deleteProduct: (id: string) => Promise<void>;
  setStock: (id: string, stock: number) => Promise<AdminProduct>;
  replaceProducts: (products: unknown[]) => Promise<AdminProduct[]>;
  resetDemoData: () => Promise<AdminProduct[]>;
};

const ProductContext = createContext<ProductContextValue | null>(null);

function normalizeProducts(value: unknown): AdminProduct[] {
  if (!Array.isArray(value)) throw new Error("Unexpected product response.");
  return value
    .map(normalizeProduct)
    .filter((product): product is AdminProduct => product !== null);
}

function normalizeOne(value: AdminProduct): AdminProduct {
  return normalizeProduct(value) ?? value;
}

export function ProductProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const pendingMutations = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const data = await requestJson<unknown[]>("/api/products");
      setProducts(normalizeProducts(data));
      setError(null);
    } catch (caught) {
      setError(readErrorMessage(caught, "Could not load products."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const syncWhenVisible = () => {
      if (document.visibilityState !== "visible" || pendingMutations.current > 0) return;
      void refresh();
    };

    const interval = window.setInterval(syncWhenVisible, 30_000);
    document.addEventListener("visibilitychange", syncWhenVisible);
    window.addEventListener("focus", syncWhenVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", syncWhenVisible);
      window.removeEventListener("focus", syncWhenVisible);
    };
  }, [refresh]);

  const runMutation = useCallback(async <T,>(work: () => Promise<T>): Promise<T> => {
    pendingMutations.current += 1;
    setIsMutating(true);

    try {
      const result = await work();
      setError(null);
      return result;
    } catch (caught) {
      const message = readErrorMessage(caught, "The product change could not be saved.");
      setError(message);
      throw new Error(message);
    } finally {
      pendingMutations.current = Math.max(0, pendingMutations.current - 1);
      setIsMutating(pendingMutations.current > 0);
    }
  }, []);

  const addProduct = useCallback(
    (input: ProductInput) =>
      runMutation(async () => {
        const { product } = await postJson<{ product: AdminProduct }>(
          "/api/admin/products",
          input,
        );
        const saved = normalizeOne(product);
        setProducts((previous) => [saved, ...previous.filter((item) => item.id !== saved.id)]);
        return saved;
      }),
    [runMutation],
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<ProductInput>) =>
      runMutation(async () => {
        const { product } = await requestJson<{ product: AdminProduct }>(
          `/api/admin/products/${encodeURIComponent(id)}`,
          { method: "PATCH", body: JSON.stringify(patch) },
        );
        const saved = normalizeOne(product);
        setProducts((previous) => previous.map((item) => (item.id === id ? saved : item)));
        return saved;
      }),
    [runMutation],
  );

  const deleteProduct = useCallback(
    (id: string) =>
      runMutation(async () => {
        await requestJson<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        setProducts((previous) => previous.filter((item) => item.id !== id));
      }),
    [runMutation],
  );

  const setStock = useCallback(
    (id: string, stock: number) =>
      updateProduct(id, { stock: Math.max(0, Math.floor(stock)) }),
    [updateProduct],
  );

  const replaceProducts = useCallback(
    (next: unknown[]) =>
      runMutation(async () => {
        const { products: imported } = await postJson<{ products: AdminProduct[] }>(
          "/api/admin/products/import",
          { products: next, mode: "replace" },
        );
        const normalized = normalizeProducts(imported);
        setProducts(normalized);
        return normalized;
      }),
    [runMutation],
  );

  const resetDemoData = useCallback(
    () =>
      runMutation(async () => {
        const { products: reset } = await postJson<{ products: AdminProduct[] }>(
          "/api/admin/products/reset",
          {},
        );
        const normalized = normalizeProducts(reset);
        setProducts(normalized);
        return normalized;
      }),
    [runMutation],
  );

  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category))).sort(),
    [products],
  );

  const value = useMemo<ProductContextValue>(
    () => ({
      products,
      categories,
      loading,
      error,
      isMutating,
      refresh,
      addProduct,
      updateProduct,
      deleteProduct,
      setStock,
      replaceProducts,
      resetDemoData,
    }),
    [
      products,
      categories,
      loading,
      error,
      isMutating,
      refresh,
      addProduct,
      updateProduct,
      deleteProduct,
      setStock,
      replaceProducts,
      resetDemoData,
    ],
  );

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

export function useProducts(): ProductContextValue {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used inside ProductProvider");
  }
  return context;
}

export { createEmptyProduct };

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
import {
  createEmptyProduct,
  createId,
  getDefaultProducts,
  loadProducts,
  saveProducts,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";

type ProductContextValue = {
  products: AdminProduct[];
  categories: string[];
  hydrated: boolean;
  addProduct: (input: ProductInput) => AdminProduct;
  updateProduct: (id: string, patch: Partial<ProductInput>) => void;
  deleteProduct: (id: string) => void;
  setStock: (id: string, stock: number) => void;
  replaceProducts: (products: AdminProduct[]) => void;
  resetDemoData: () => void;
};

const ProductContext = createContext<ProductContextValue | null>(null);

export function ProductProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProduct[]>(() => getDefaultProducts());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProducts(loadProducts());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveProducts(products);
  }, [products, hydrated]);

  const addProduct = useCallback((input: ProductInput) => {
    const now = new Date().toISOString();
    const product: AdminProduct = {
      ...input,
      id: createId(),
      createdAt: now,
      updatedAt: now,
    };
    setProducts((previous) => [product, ...previous]);
    return product;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<ProductInput>) => {
    setProducts((previous) =>
      previous.map((product) =>
        product.id === id
          ? { ...product, ...patch, updatedAt: new Date().toISOString() }
          : product,
      ),
    );
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((previous) => previous.filter((product) => product.id !== id));
  }, []);

  const setStock = useCallback((id: string, stock: number) => {
    setProducts((previous) =>
      previous.map((product) =>
        product.id === id
          ? {
              ...product,
              stock: Math.max(0, Math.floor(stock)),
              updatedAt: new Date().toISOString(),
            }
          : product,
      ),
    );
  }, []);

  const replaceProducts = useCallback((next: AdminProduct[]) => setProducts(next), []);

  const resetDemoData = useCallback(() => setProducts(getDefaultProducts()), []);

  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category))).sort(),
    [products],
  );

  const value = useMemo<ProductContextValue>(
    () => ({
      products,
      categories,
      hydrated,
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
      hydrated,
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

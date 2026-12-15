import type { Product } from "./products";
import { CATEGORY_NAME_BY_SLUG, normalizeCategorySlug } from "./catalog";

export const LOW_STOCK_THRESHOLD = 5;

export type AdminProduct = {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  image: string;
  description: string;
  featured: boolean;
  rating: number;
  reviews: number;
  features: string[];
  createdAt: string;
  updatedAt: string;
};

export type ProductInput = Omit<AdminProduct, "id" | "createdAt" | "updatedAt">;
export type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

export const CATEGORY_OPTIONS = [
  "Watches",
  "Rings",
  "Clothes",
  "Headphones",
  "Shoes",
] as const;

export const DEFAULT_PRODUCTS: AdminProduct[] = [];

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return "out-of-stock";
  if (stock <= LOW_STOCK_THRESHOLD) return "low-stock";
  return "in-stock";
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `product-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyProduct(): ProductInput {
  return {
    sku: "",
    name: "",
    brand: "AL HERMAIN",
    category: CATEGORY_OPTIONS[0],
    price: 0,
    compareAtPrice: null,
    stock: 0,
    image: "",
    description: "",
    featured: false,
    rating: 4.8,
    reviews: 0,
    features: [],
  };
}

function asNumber(value: unknown, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function normalizeProduct(value: unknown): AdminProduct | null {
  if (typeof value !== "object" || value === null) return null;
  const item = value as Record<string, unknown>;
  if (typeof item.name !== "string" || !item.name.trim()) return null;

  const now = new Date().toISOString();
  const price = Math.max(0, asNumber(item.price, 0));
  const compareAt = item.compareAtPrice;
  const features = Array.isArray(item.features)
    ? item.features.filter((feature): feature is string => typeof feature === "string")
    : [];

  const rawCategory =
    typeof item.category === "string" && item.category.trim() ? item.category.trim() : "Uncategorized";
  const categorySlug = normalizeCategorySlug(rawCategory);

  return {
    id: typeof item.id === "string" && item.id ? item.id : createId(),
    sku: typeof item.sku === "string" ? item.sku : "",
    name: item.name.trim(),
    brand:
      typeof item.brand === "string" && item.brand.trim()
        ? item.brand.trim().slice(0, 100)
        : "AL HERMAIN",
    category: categorySlug ? CATEGORY_NAME_BY_SLUG[categorySlug] : rawCategory,
    price,
    compareAtPrice:
      compareAt === null || compareAt === undefined || compareAt === ""
        ? null
        : Math.max(0, asNumber(compareAt, 0)) || null,
    stock: Math.max(0, Math.floor(asNumber(item.stock, 0))),
    image: typeof item.image === "string" ? item.image : "",
    description: typeof item.description === "string" ? item.description : "",
    featured: item.featured === true,
    rating: Math.min(5, Math.max(0, asNumber(item.rating, 4.8))),
    reviews: Math.max(0, Math.floor(asNumber(item.reviews, 0))),
    features,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : now,
  };
}

export function getDefaultProducts(): AdminProduct[] {
  return DEFAULT_PRODUCTS.map((product) => ({
    ...product,
    features: [...product.features],
  }));
}

export function toStorefrontProduct(product: AdminProduct): Product {
  return {
    id: product.id,
    name: product.name,
    brand: product.brand || "AL HERMAIN",
    category: product.category,
    image: product.image || "",
    price: product.price,
    oldPrice: product.compareAtPrice ?? undefined,
    rating: product.rating,
    reviews: product.reviews,
    badge: product.featured ? "Featured" : undefined,
    description: product.description,
    features: product.features,
    inStock: product.stock > 0,
  };
}

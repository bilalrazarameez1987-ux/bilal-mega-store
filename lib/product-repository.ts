import type { Product } from "./products";
import { CATEGORY_NAME_BY_SLUG, normalizeCategorySlug, type ProductAttributes } from "./catalog";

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
  attributes: ProductAttributes;
  createdAt: string;
  updatedAt: string;
};

export type ProductInput = Omit<AdminProduct, "id" | "createdAt" | "updatedAt">;
export type StockStatus = "in-stock" | "low-stock" | "out-of-stock";

export const CATEGORY_OPTIONS = [
  "Watches",
  "Rings",
  "Headphones",
  "Clothes",
  "Shoes",
  "Attar & Perfume",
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

export function createEmptyAttributes(): ProductAttributes {
  return {};
}

export function createEmptyProduct(): ProductInput {
  return {
    sku: "",
    name: "",
    brand: "AL HERMAIN",
    category: "",
    price: 0,
    compareAtPrice: null,
    stock: 0,
    image: "",
    description: "",
    featured: false,
    rating: 4.8,
    reviews: 0,
    features: [],
    attributes: createEmptyAttributes(),
  };
}

function asNumber(value: unknown, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

const STRAP_MATERIALS = new Set(["Leather", "Metal", "Silicone"]);
const MOVEMENTS = new Set(["Analog", "Digital", "Smart"]);
const RING_MATERIALS_SET = new Set(["Gold", "Silver", "Titanium"]);
const HEADPHONE_TYPES_SET = new Set(["Over-Ear", "In-Ear", "Wireless/ANC"]);
const CLOTHING_SIZES_SET = new Set(["S", "M", "L", "XL"]);
const CLOTHING_FITS_SET = new Set(["Men", "Women", "Unisex"]);
const SHOE_STYLES_SET = new Set(["Sneakers", "Formal", "Running"]);

function asTrimmedString(value: unknown, max = 40): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim().slice(0, max);
  return text || undefined;
}

function asEnum<T extends string>(value: unknown, allowed: Set<T>): T | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim() as T;
  return allowed.has(text) ? text : undefined;
}

export function normalizeAttributes(value: unknown): ProductAttributes {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const item = value as Record<string, unknown>;
  const attrs: ProductAttributes = {};

  const strapMaterial = asEnum(item.strapMaterial, STRAP_MATERIALS);
  if (strapMaterial) attrs.strapMaterial = strapMaterial as ProductAttributes["strapMaterial"];

  const movement = asEnum(item.movement, MOVEMENTS);
  if (movement) attrs.movement = movement as ProductAttributes["movement"];

  const material = asEnum(item.material, RING_MATERIALS_SET);
  if (material) attrs.material = material as ProductAttributes["material"];

  const ringSize = asTrimmedString(item.ringSize, 20);
  if (ringSize) attrs.ringSize = ringSize;

  const headphoneType = asEnum(item.headphoneType, HEADPHONE_TYPES_SET);
  if (headphoneType) attrs.headphoneType = headphoneType as ProductAttributes["headphoneType"];

  const rawSizes = item.sizes ?? item.size; // compat: "size" (string) -> sizes
  if (Array.isArray(rawSizes)) {
    const sizes = rawSizes
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter((entry): entry is "S" | "M" | "L" | "XL" => CLOTHING_SIZES_SET.has(entry as "S" | "M" | "L" | "XL"));
    const unique = Array.from(new Set(sizes));
    if (unique.length > 0) attrs.sizes = unique as ProductAttributes["sizes"];
  } else if (typeof rawSizes === "string" && CLOTHING_SIZES_SET.has(rawSizes.trim() as "S" | "M" | "L" | "XL")) {
    attrs.sizes = [rawSizes.trim() as "S" | "M" | "L" | "XL"];
  }

  const genderFit = asEnum(item.genderFit, CLOTHING_FITS_SET);
  if (genderFit) attrs.genderFit = genderFit as ProductAttributes["genderFit"];

  const shoeSize = asTrimmedString(item.shoeSize, 20);
  if (shoeSize) attrs.shoeSize = shoeSize;

  const style = asEnum(item.style, SHOE_STYLES_SET);
  if (style) attrs.style = style as ProductAttributes["style"];

  return attrs;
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
    attributes: normalizeAttributes(item.attributes),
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

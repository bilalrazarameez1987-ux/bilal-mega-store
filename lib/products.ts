export const CATEGORY_OPTIONS = [
  "Couple Watches",
  "Men's Watches",
  "Women's Watches",
  "Gift Sets",
  "Accessories",
] as const;

export const SORT_OPTIONS = [
  "featured",
  "price-low",
  "price-high",
  "rating",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  badge?: string;
  description: string;
  features: string[];
  inStock: boolean;
};

export function formatPrice(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

export function discountPercent(product: Product): number {
  if (!product.oldPrice || product.oldPrice <= product.price) return 0;
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
}

export const FALLBACK_PRODUCT_IMAGE = "/images/watch-black.jpeg";

/** Accepts local paths, absolute URLs and data/blob uploads. */
export function normalizeImageSrc(src: string | null | undefined): string {
  const value = (src ?? "").trim();
  if (!value) return FALLBACK_PRODUCT_IMAGE;
  if (
    value.startsWith("/") ||
    value.startsWith("data:") ||
    value.startsWith("blob:") ||
    value.startsWith("http://") ||
    value.startsWith("https://")
  ) {
    return value;
  }
  // Tolerate "images/watch.jpg" entered without the leading slash.
  return `/${value}`;
}

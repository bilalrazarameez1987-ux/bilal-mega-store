export const CATEGORY_OPTIONS = [
  "Watches",
  "Clothes",
  "Rings",
  "Shoes",
  "Headphones",
  "Attar & Perfume",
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

// Clean inline placeholder (no network, no 404). Used only when an image is missing/broken.
export const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='800' viewBox='0 0 800 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23161616'/%3E%3Cstop offset='100%25' stop-color='%230b0b0b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='800' fill='url(%23g)'/%3E%3Crect x='250' y='220' width='300' height='220' rx='18' fill='none' stroke='%23d4a017' stroke-width='10' opacity='.55'/%3E%3Ccircle cx='400' cy='330' r='58' fill='none' stroke='%23d4a017' stroke-width='10' opacity='.55'/%3E%3Cpath d='M285 410l75-75 55 55 45-35 55 55' fill='none' stroke='%23d4a017' stroke-width='10' stroke-linecap='round' stroke-linejoin='round' opacity='.55'/%3E%3Ctext x='400' y='545' text-anchor='middle' fill='%23f2d38a' font-family='Arial,Helvetica,sans-serif' font-size='34'%3EImage unavailable%3C/text%3E%3C/svg%3E";

/** Accepts local paths, absolute URLs and data/blob uploads. */
export function normalizeImageSrc(src: string | null | undefined): string {
  const value = (src ?? "").trim();
  if (!value) return "";
  if (value.startsWith("data:") || value.startsWith("blob:")) return value;
  if (value.startsWith("https://") || value.startsWith("http://")) return value;
  // Protocol-relative URLs.
  if (value.startsWith("//")) return `https:${value}`;
  // Windows/local file paths accidentally stored in DB -> keep as basename under /images/ is unsafe;
  // leave to caller/migration, but avoid rendering broken local disk paths.
  if (/^[a-zA-Z]:[\\/]/.test(value) || value.startsWith("\\\\")) return "";
  // Normalize relative paths.
  const normalized = value.replace(/\\/g, "/").replace(/^\.\/+/, "");
  if (normalized.startsWith("/")) return normalized;
  if (normalized.startsWith("public/")) return `/${normalized.slice("public/".length)}`;
  if (normalized.startsWith("images/")) return `/${normalized}`;
  // Tolerate bare filenames entered without a folder.
  if (!normalized.includes("/")) return `/images/${normalized}`;
  return `/${normalized.replace(/^\/+/, "")}`;
}

export function isProductImageApiPath(src: string | null | undefined, id?: string): boolean {
  const value = (src ?? "").trim();
  if (!value.startsWith("/api/product-image/")) return false;
  if (!id) return true;
  return value === `/api/product-image/${encodeURIComponent(id)}`;
}

/**
 * Returns a browser-safe image src. Large data: URLs are mapped to the
 * product image API route to keep JSON/RSC payloads small and stable.
 */
export function toPublicImageSrc(
  id: string,
  src: string | null | undefined,
  version?: string | null,
): string {
  const value = (src ?? "").trim();
  if (!value) return "";
  if (value.startsWith("data:")) {
    const v = (version ?? "").trim();
    const query = v ? `?v=${encodeURIComponent(v)}` : "";
    return `/api/product-image/${encodeURIComponent(id)}${query}`;
  }
  return normalizeImageSrc(value);
}

export function isMissingImageSrc(src: string | null | undefined): boolean {
  return normalizeImageSrc(src) === "";
}

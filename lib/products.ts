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

export const STORE_CATEGORIES = [
  {
    slug: "watches",
    name: "Watches",
    tagline: "Timeless pieces for every moment",
    description: "From classic analog to smart everyday wear.",
    accent: "#d9ae4a",
  },
  {
    slug: "rings",
    name: "Rings",
    tagline: "Crafted to be cherished",
    description: "Statement bands and everyday elegance.",
    accent: "#e0b7a4",
  },
  {
    slug: "headphones",
    name: "Headphones",
    tagline: "Sound that moves you",
    description: "Immersive audio for work, travel, and play.",
    accent: "#8fb3ff",
  },
  {
    slug: "clothes",
    name: "Clothes",
    tagline: "Wear your confidence",
    description: "Everyday essentials with a premium feel.",
    accent: "#a7d7a1",
  },
  {
    slug: "shoes",
    name: "Shoes",
    tagline: "Step into comfort",
    description: "Built for the street, the office, and beyond.",
    accent: "#f0b07a",
  },
] as const;

export type CategorySlug = (typeof STORE_CATEGORIES)[number]["slug"];

export type StoreCategory = (typeof STORE_CATEGORIES)[number];

export function getCategoryBySlug(slug: string): StoreCategory | undefined {
  return STORE_CATEGORIES.find((category) => category.slug === slug);
}

export function isCategorySlug(slug: string): slug is CategorySlug {
  return STORE_CATEGORIES.some((category) => category.slug === slug);
}

export type CatalogProduct = {
  id: string;
  name: string;
  brand: string;
  category: CategorySlug;
  price: number;
  oldPrice?: number;
  image: string;
  rating: number;
  reviews: number;
  badge?: string;
  description: string;
  features: string[];
  inStock: boolean;
  // Watches
  strapMaterial?: "Leather" | "Metal" | "Silicone";
  movement?: "Analog" | "Digital" | "Smart";
  // Rings
  material?: "Gold" | "Silver" | "Titanium";
  ringSize?: string;
  // Headphones
  headphoneType?: "Over-Ear" | "In-Ear" | "Wireless/ANC";
  // Clothes
  size?: "S" | "M" | "L" | "XL";
  genderFit?: "Men" | "Women" | "Unisex";
  // Shoes
  shoeSize?: string;
  style?: "Sneakers" | "Formal" | "Running";
};

export const CATALOG_PRODUCTS: CatalogProduct[] = [];

export function getProductsByCategory(slug: CategorySlug): CatalogProduct[] {
  return CATALOG_PRODUCTS.filter((product) => product.category === slug);
}

export function formatPrice(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

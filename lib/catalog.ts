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
  {
    slug: "attar-perfume",
    name: "Attar & Perfume",
    tagline: "Fragrance that leaves a mark",
    description: "Long-lasting attars and perfumes for every mood.",
    accent: "#c9a07a",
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

export const CATEGORY_NAME_BY_SLUG: Record<CategorySlug, string> = {
  watches: "Watches",
  clothes: "Clothes",
  rings: "Rings",
  shoes: "Shoes",
  headphones: "Headphones",
  "attar-perfume": "Attar & Perfume",
};

/** Maps a stored category name/slug to one of the 5 canonical category slugs. */
export function normalizeCategorySlug(value: string): CategorySlug | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;

  for (const category of STORE_CATEGORIES) {
    if (normalized === category.slug || normalized === category.name.toLowerCase()) {
      return category.slug;
    }
  }

  // Legacy watch-store category names from older catalog versions.
  if (
    normalized === "gift sets" ||
    normalized === "gift set" ||
    normalized === "accessories" ||
    normalized === "accessory"
  ) {
    return "watches";
  }

  // Safe keyword fallback for legacy/custom names (no cross-category overlap).
  if (normalized.includes("watch")) return "watches";
  if (normalized.includes("headphone") || normalized.includes("earbud") || normalized.includes("earphone")) return "headphones";
  if (normalized.includes("shoe") || normalized.includes("sneaker") || normalized.includes("footwear") || normalized.includes("sandal")) return "shoes";
  if (normalized.includes("ring")) return "rings";
  if (normalized.includes("cloth") || normalized.includes("shirt") || normalized.includes("apparel") || normalized.includes("dress")) return "clothes";
  if (
    normalized.includes("attar") ||
    normalized.includes("perfume") ||
    normalized.includes("fragrance") ||
    normalized.includes("scent")
  ) {
    return "attar-perfume";
  }

  return null;
}

export function normalizeCategoryName(value: string): string {
  const slug = normalizeCategorySlug(value);
  return slug ? CATEGORY_NAME_BY_SLUG[slug] : value.trim();
}

export type ProductAttributes = {
  // Watches
  strapMaterial?: "Leather" | "Metal" | "Silicone";
  movement?: "Analog" | "Digital" | "Smart";
  // Rings
  material?: "Gold" | "Silver" | "Titanium";
  ringSize?: string;
  // Headphones
  headphoneType?: "Over-Ear" | "In-Ear" | "Wireless/ANC";
  // Clothes
  sizes?: ("S" | "M" | "L" | "XL")[];
  genderFit?: "Men" | "Women" | "Unisex";
  // Shoes
  shoeSize?: string;
  style?: "Sneakers" | "Formal" | "Running";
};

export const WATCH_STRAP_MATERIALS = ["Leather", "Metal", "Silicone"] as const;
export const WATCH_MOVEMENTS = ["Analog", "Digital", "Smart"] as const;
export const RING_MATERIALS = ["Gold", "Silver", "Titanium"] as const;
export const HEADPHONE_TYPES = ["Over-Ear", "In-Ear", "Wireless/ANC"] as const;
export const CLOTHING_SIZES = ["S", "M", "L", "XL"] as const;
export const CLOTHING_FITS = ["Men", "Women", "Unisex"] as const;
export const SHOE_STYLES = ["Sneakers", "Formal", "Running"] as const;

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
} & ProductAttributes;

export const CATALOG_PRODUCTS: CatalogProduct[] = [];

export function getProductsByCategory(slug: CategorySlug): CatalogProduct[] {
  return CATALOG_PRODUCTS.filter((product) => product.category === slug);
}

export function formatPrice(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

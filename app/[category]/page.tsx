import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { CategoryStore } from "@/components/category-store";
import {
  STORE_CATEGORIES,
  getCategoryBySlug,
  getProductsByCategory,
  type CatalogProduct,
  type CategorySlug,
} from "@/lib/catalog";
import { listProducts } from "@/lib/product-store";

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return STORE_CATEGORIES.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} Store | Bilal Mega Store`,
    description: `Shop ${category.name.toLowerCase()} at Bilal Mega Store. ${category.tagline}.`,
  };
}

function matchesCategorySlug(categoryValue: string, slug: CategorySlug): boolean {
  const value = categoryValue.trim().toLowerCase();
  if (!value) return false;
  if (value === slug) return true;

  if (slug === "watches") {
    return value.includes("watch") || value === "gift sets" || value === "gift set";
  }
  if (slug === "rings") {
    return value.includes("ring") || value.includes("accessor") || value.includes("jewel");
  }
  if (slug === "headphones") {
    return value.includes("headphone") || value.includes("earbud") || value.includes("earphone") || value.includes("audio");
  }
  if (slug === "clothes") {
    return value.includes("cloth") || value.includes("shirt") || value.includes("suit") || value.includes("dress") || value.includes("apparel");
  }
  if (slug === "shoes") {
    return value.includes("shoe") || value.includes("sneaker") || value.includes("footwear") || value.includes("sandal");
  }
  return false;
}

async function getDbProductsForCategory(slug: CategorySlug): Promise<CatalogProduct[]> {
  try {
    const products = await listProducts();
    return products
      .filter((product) => matchesCategorySlug(product.category, slug))
      .map((product) => ({
        id: product.id,
        name: product.name,
        brand: product.brand || "AL HERMAIN",
        category: slug,
        price: product.price,
        oldPrice: product.compareAtPrice ?? undefined,
        image: product.image || "",
        rating: product.rating,
        reviews: product.reviews,
        badge: product.featured ? "Featured" : undefined,
        description: product.description,
        features: product.features,
        inStock: product.stock > 0,
      }));
  } catch {
    return [];
  }
}

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const [catalogProducts, dbProducts] = await Promise.all([
    Promise.resolve(getProductsByCategory(category.slug)),
    getDbProductsForCategory(category.slug),
  ]);

  const seen = new Set<string>();
  const products = [...catalogProducts, ...dbProducts].filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });

  return (
    <>
      <Header />
      <main>
        <CategoryStore category={category} products={products} />
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
    </>
  );
}
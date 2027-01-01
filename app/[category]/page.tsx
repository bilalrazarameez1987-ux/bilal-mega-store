import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { WelcomeBanner } from "@/components/welcome-banner";
import { CategoryStore } from "@/components/category-store";
import {
  STORE_CATEGORIES,
  getCategoryBySlug,
  getProductsByCategory,
  normalizeCategorySlug,
  type CatalogProduct,
  type CategorySlug,
} from "@/lib/catalog";
import { toPublicImageSrc } from "@/lib/products";
import { listStorefrontProducts } from "@/lib/product-store";

export const revalidate = 300;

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

const getCachedStorefrontProductsByCategory = (slug: CategorySlug) =>
  unstable_cache(
    async (): Promise<CatalogProduct[]> => {
      try {
        const products = await listStorefrontProducts({ category: slug, limit: 60 });
        return products
          .filter((product) => normalizeCategorySlug(product.category) === slug)
          .map((product) => ({
            id: product.id,
            name: product.name,
            brand: product.brand || "AL HERMAIN",
            category: slug,
            price: product.price,
            oldPrice: product.compareAtPrice ?? undefined,
            image: toPublicImageSrc(product.id, product.image, product.updatedAt),
            rating: product.rating,
            reviews: product.reviews,
            badge: product.featured ? "Featured" : undefined,
            description: product.description,
            features: product.features,
            inStock: product.stock > 0,
            // Category-specific attributes (used by storefront filters/specs).
            ...(product.attributes ?? {}),
          }));
      } catch {
        return [];
      }
    },
    ["storefront-category-products", slug],
    { tags: ["products"], revalidate: 300 },
  );

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const catalogProducts = getProductsByCategory(category.slug);
  const dbProducts = await getCachedStorefrontProductsByCategory(category.slug)();

  const seen = new Set<string>();
  const products = [...catalogProducts, ...dbProducts].filter((product) => {
    if (seen.has(product.id)) return false;
    seen.add(product.id);
    return true;
  });

  return (
    <>
      <WelcomeBanner />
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
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { CategoryStore } from "@/components/category-store";
import { STORE_CATEGORIES, getCategoryBySlug, getProductsByCategory } from "@/lib/catalog";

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

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const products = getProductsByCategory(category.slug);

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
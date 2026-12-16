import Link from "next/link";
import type { StoreCategory } from "@/lib/catalog";

const CATEGORY_IMAGES: Record<StoreCategory["slug"], { src: string; alt: string }> = {
  watches: {
    src: "/images/banners/watches-men.jpg",
    alt: "Watches category",
  },
  rings: {
    src: "/images/banners/rings.jpg",
    alt: "Rings category",
  },
  headphones: {
    src: "/images/banners/headphones.jpg",
    alt: "Headphones category",
  },
  clothes: {
    src: "/images/banners/ladies-suits.jpg",
    alt: "Clothes category",
  },
  shoes: {
    src: "/images/banners/shoes-men.jpg",
    alt: "Shoes category",
  },
};

export function CategoryIconCard({ category }: { category: StoreCategory }) {
  const image = CATEGORY_IMAGES[category.slug];

  return (
    <Link href={`/${category.slug}`} className="category-icon-card">
      <span className="category-icon-badge" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt=""
          className="category-icon-photo"
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="category-icon-name">{category.name}</span>
      <span className="category-icon-tagline">{category.tagline}</span>
    </Link>
  );
}

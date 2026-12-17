"use client";

import Link from "next/link";
import { useState } from "react";
import type { StoreCategory } from "@/lib/catalog";

const CATEGORY_IMAGES: Record<StoreCategory["slug"], { src: string; alt: string; fallback: string }> = {
  watches: {
    src: "/images/banners/watches-men.jpg",
    alt: "Watches category",
    fallback: "⌚",
  },
  rings: {
    src: "/images/banners/rings.jpg",
    alt: "Rings category",
    fallback: "💍",
  },
  headphones: {
    src: "/images/banners/headphones.jpg",
    alt: "Headphones category",
    fallback: "🎧",
  },
  clothes: {
    src: "/images/banners/ladies-suits.jpg",
    alt: "Clothes category",
    fallback: "👕",
  },
  shoes: {
    src: "/images/banners/shoes-men.jpg",
    alt: "Shoes category",
    fallback: "👟",
  },
  "attar-perfume": {
    src: "/images/banners/attar-perfume-dp.webp",
    alt: "Attar and perfume category",
    fallback: "🧴",
  },
};

export function CategoryIconCard({ category }: { category: StoreCategory }) {
  const image = CATEGORY_IMAGES[category.slug];
  const [failed, setFailed] = useState(false);

  return (
    <Link href={`/${category.slug}`} className="category-icon-card">
      <span className="category-icon-badge" aria-hidden="true">
        {!failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt=""
            className="category-icon-photo"
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
          />
        ) : (
          <span style={{ fontSize: "2rem", lineHeight: 1 }}>{image.fallback}</span>
        )}
      </span>
      <span className="category-icon-name">{category.name}</span>
      <span className="category-icon-tagline">{category.tagline}</span>
    </Link>
  );
}

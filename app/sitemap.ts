import type { MetadataRoute } from "next";
import { STORE_CATEGORIES } from "@/lib/catalog";

const BASE_URL = "https://bilal-mega-store.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const categoryPages: MetadataRoute.Sitemap = STORE_CATEGORIES.map((category) => ({
    url: `${BASE_URL}/${category.slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: BASE_URL,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    ...categoryPages,
  ];
}

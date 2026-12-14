import Link from "next/link";
import type { StoreCategory } from "@/lib/catalog";

function CategoryIcon({ slug }: { slug: StoreCategory["slug"] }) {
  const common = {
    className: "category-icon-svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (slug) {
    case "watches":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5.5" />
          <path d="M12 9v3l2 1.2" />
          <path d="M9 3.5h6l-.8 3.2H9.8L9 3.5Zm0 17h6l-.8-3.2H9.8L9 20.5Z" />
        </svg>
      );
    case "rings":
      return (
        <svg {...common}>
          <path d="M8 7 6 9.5 12 20l6-10.5L16 7H8Z" />
          <path d="M6 9.5h12M9.2 7 12 20l2.8-13M8 7l1.6 2.5L12 7l2.4 2.5L16 7" />
        </svg>
      );
    case "headphones":
      return (
        <svg {...common}>
          <path d="M4 13.5a8 8 0 0 1 16 0" />
          <rect x="3.5" y="12.5" width="3.8" height="6" rx="1.2" />
          <rect x="16.7" y="12.5" width="3.8" height="6" rx="1.2" />
          <path d="M4 13.5v-1a8 8 0 0 1 16 0v1" />
        </svg>
      );
    case "clothes":
      return (
        <svg {...common}>
          <path d="M8.5 4.5 12 7l3.5-2.5L20 7l-2 3.5V20H6V10.5L4 7l4.5-2.5Z" />
          <path d="M9 4.5a3 3 0 0 0 6 0" />
        </svg>
      );
    case "shoes":
      return (
        <svg {...common}>
          <path d="M3 14.5c2 0 3.2-.8 4.5-2l1.2 1.2c.7.7 1.6 1.1 2.6 1.1H21v2.2a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 16.8v-2.3Z" />
          <path d="M7.5 12.5 10 8l3 2 1.5-1.5L18 12" />
        </svg>
      );
  }
}

export function CategoryIconCard({ category }: { category: StoreCategory }) {
  return (
    <Link href={`/${category.slug}`} className="category-icon-card">
      <span className="category-icon-badge" aria-hidden="true">
        <CategoryIcon slug={category.slug} />
      </span>
      <span className="category-icon-name">{category.name}</span>
      <span className="category-icon-tagline">{category.tagline}</span>
    </Link>
  );
}

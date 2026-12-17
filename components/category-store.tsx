"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STORE_CATEGORIES, formatPrice, type CatalogProduct, type StoreCategory } from "@/lib/catalog";
import { CategoryProductCard } from "@/components/category-product-card";

type SortOption = "featured" | "price-low" | "price-high" | "newest";

const sortLabels: Record<SortOption, string> = {
  featured: "Featured",
  "price-low": "Price: Low to High",
  "price-high": "Price: High to Low",
  newest: "Newest",
};

type FilterKey =
  | "strapMaterial"
  | "movement"
  | "material"
  | "ringSize"
  | "headphoneType"
  | "sizes"
  | "genderFit"
  | "shoeSize"
  | "style";

type FilterDef = {
  key: FilterKey;
  label: string;
  options: string[];
};

function uniqueValues(products: CatalogProduct[], key: FilterKey): string[] {
  const seen = new Set<string>();
  for (const product of products) {
    const value = product[key];
    if (typeof value === "string" && value.trim()) {
      seen.add(value);
    } else if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === "string" && entry.trim()) seen.add(entry);
      }
    }
  }
  return Array.from(seen);
}

function matchesFilter(product: CatalogProduct, key: FilterKey, selected: string): boolean {
  const value = product[key];
  if (Array.isArray(value)) return value.includes(selected as never);
  return value === selected;
}

function filtersForCategory(category: StoreCategory, products: CatalogProduct[]): FilterDef[] {
  switch (category.slug) {
    case "watches":
      return [
        { key: "strapMaterial", label: "Strap material", options: ["Leather", "Metal", "Silicone"] },
        { key: "movement", label: "Movement", options: ["Analog", "Digital", "Smart"] },
      ];
    case "rings":
      return [
        { key: "material", label: "Material", options: ["Gold", "Silver", "Titanium"] },
        { key: "ringSize", label: "Ring size", options: uniqueValues(products, "ringSize").sort((a, b) => Number(a) - Number(b)) },
      ];
    case "headphones":
      return [
        { key: "headphoneType", label: "Type", options: ["Over-Ear", "In-Ear", "Wireless/ANC"] },
      ];
    case "clothes":
      return [
        { key: "sizes", label: "Size", options: ["S", "M", "L", "XL"] },
        { key: "genderFit", label: "Fit", options: ["Men", "Women", "Unisex"] },
      ];
    case "shoes":
      return [
        { key: "shoeSize", label: "Shoe size", options: uniqueValues(products, "shoeSize").sort((a, b) => Number(a) - Number(b)) },
        { key: "style", label: "Style", options: ["Sneakers", "Formal", "Running"] },
      ];
    case "attar-perfume":
      return [];
  }
}

export function CategoryStore({
  category,
  products,
}: {
  category: StoreCategory;
  products: CatalogProduct[];
}) {
  const [sort, setSort] = useState<SortOption>("featured");
  const [filters, setFilters] = useState<Partial<Record<FilterKey, string>>>({});

  const filterDefs = useMemo(() => filtersForCategory(category, products), [category, products]);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      return filterDefs.every((def) => {
        const selected = filters[def.key];
        if (!selected) return true;
        return matchesFilter(product, def.key, selected);
      });
    });

    switch (sort) {
      case "price-low":
        return [...filtered].sort((a, b) => a.price - b.price);
      case "price-high":
        return [...filtered].sort((a, b) => b.price - a.price);
      case "newest":
        return [...filtered].reverse();
      default:
        return filtered;
    }
  }, [products, filterDefs, filters, sort]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  function setFilter(key: FilterKey, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function clearFilters() {
    setFilters({});
    setSort("featured");
  }

  const prices = products.map((p) => p.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

  return (
    <div className="category-store">
      <section className="category-hero">
        <div className="container">
          <div className="category-breadcrumb">
            <Link href="/" className="breadcrumb-back">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5m6-6-6 6 6 6" />
              </svg>
              Back to home
            </Link>
            <span className="breadcrumb-trail" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>{category.name}</span>
            </span>
          </div>

          <div className="category-hero-inner">
            <p className="eyebrow">Dedicated store</p>
            <h1 className="category-hero-title">
              {category.name} <span className="category-hero-accent">Store</span>
            </h1>
            <p className="category-hero-description">{category.tagline}. {category.description}</p>
            <div className="category-hero-meta">
              <span className="category-meta-pill">
                <strong>{products.length}</strong> {products.length === 1 ? "item" : "items"}
              </span>
              {products.length > 0 && (
                <span className="category-meta-pill">
                  From <strong>{formatPrice(minPrice)}</strong> to <strong>{formatPrice(maxPrice)}</strong>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="category-switcher" aria-label="Switch category">
        <div className="container category-switcher-inner">
          <span className="category-switcher-label">Browse</span>
          <div className="category-switcher-links">
            {STORE_CATEGORIES.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className={`category-switcher-link${item.slug === category.slug ? " is-active" : ""}`}
                aria-current={item.slug === category.slug ? "page" : undefined}
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <section className="category-products-section">
        <div className="container">
          <div className="category-toolbar">
            <div className="category-filters">
              {filterDefs.map((def) => (
                <label key={def.key} className="filter-select">
                  <span>{def.label}</span>
                  <select
                    value={filters[def.key] ?? ""}
                    onChange={(event) => setFilter(def.key, event.target.value)}
                  >
                    <option value="">All</option>
                    {def.options.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              ))}
              {activeFilterCount > 0 && (
                <button type="button" className="filter-clear" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>

            <label className="sort-control">
              <span>Sort by</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
                {Object.entries(sortLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <p className="result-count">
            Showing <strong>{visibleProducts.length}</strong>{" "}
            {visibleProducts.length === 1 ? "product" : "products"}
            {activeFilterCount > 0 ? " (filtered)" : ""}
          </p>

          {visibleProducts.length > 0 ? (
            <div className="category-product-grid">
              {visibleProducts.map((product, index) => (
                <CategoryProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <span aria-hidden="true">⌕</span>
              <h3>{products.length === 0 ? "No products available yet" : "No products match these filters"}</h3>
              <p>
                {products.length === 0
                  ? `New ${category.name.toLowerCase()} will be added here soon.`
                  : `Try clearing a filter to see more of the ${category.name.toLowerCase()} collection.`}
              </p>
              {products.length > 0 && (
                <button type="button" className="button button-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

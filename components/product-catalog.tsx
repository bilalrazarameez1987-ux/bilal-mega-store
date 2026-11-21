"use client";

import { useMemo } from "react";
import { useStore } from "@/components/store-provider";
import { useProducts } from "@/components/product-provider";
import { ProductCard } from "@/components/product-card";
import { toStorefrontProduct } from "@/lib/product-repository";
import { type SortOption } from "@/lib/products";

const sortLabels: Record<SortOption, string> = {
  featured: "Featured",
  "price-low": "Price: low to high",
  "price-high": "Price: high to low",
  rating: "Top rated",
};

export function ProductCatalog() {
  const { search, setSearch, category, setCategory, sort, setSort } = useStore();
  const { products: adminProducts, categories, loading, error, refresh } = useProducts();

  const products = useMemo(
    () => adminProducts.map(toStorefrontProduct),
    [adminProducts],
  );

  const categoryOptions = useMemo(() => ["All", ...categories], [categories]);
  const activeCategory = categoryOptions.includes(category) ? category : "All";

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesSearch =
        !query ||
        [product.name, product.brand, product.category, product.description]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesCategory && matchesSearch;
    });

    switch (sort) {
      case "price-low":
        return [...filtered].sort((a, b) => a.price - b.price);
      case "price-high":
        return [...filtered].sort((a, b) => b.price - a.price);
      case "rating":
        return [...filtered].sort((a, b) => b.rating - a.rating);
      default:
        return filtered;
    }
  }, [products, search, activeCategory, sort]);

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setSort("featured");
  }

  return (
    <section className="products-section" id="products">
      <div className="container">
        <div className="section-heading">
          <p className="eyebrow">The collection</p>
          <h2>Find your perfect timepiece</h2>
          <p>Matching pairs, everyday essentials and gifts made to impress.</p>
        </div>

        <div className="catalog-toolbar">
          <div className="category-filters" role="group" aria-label="Filter by category">
            {categoryOptions.map((item) => (
              <button
                type="button"
                key={item}
                className={`filter-chip${activeCategory === item ? " is-active" : ""}`}
                onClick={() => setCategory(item)}
                aria-pressed={activeCategory === item}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="sort-control">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
            >
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        <p className="result-count">
          Showing <strong>{visibleProducts.length}</strong>{" "}
          {visibleProducts.length === 1 ? "product" : "products"}
        </p>

        {loading && products.length === 0 ? (
          <div className="catalog-loading" role="status" aria-live="polite">
            Loading the collection…
          </div>
        ) : error && products.length === 0 ? (
          <div className="empty-results">
            <span aria-hidden="true">⌚</span>
            <h3>Products unavailable</h3>
            <p>{error}</p>
            <button type="button" className="button button-primary" onClick={() => void refresh()}>
              Try again
            </button>
          </div>
        ) : visibleProducts.length > 0 ? (
          <div className="product-grid">
            {visibleProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        ) : (
          <div className="empty-results">
            <span aria-hidden="true">⌚</span>
            <h3>No watches found</h3>
            <p>Try a different search or browse the full collection.</p>
            <button type="button" className="button button-primary" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

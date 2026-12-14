import { STORE_CATEGORIES } from "@/lib/catalog";
import { CategoryIconCard } from "@/components/category-icon-card";

export function CategoryGrid() {
  return (
    <section className="category-grid-section" id="categories" aria-labelledby="categories-heading">
      <div className="container">
        <div className="section-heading section-heading-center">
          <p className="eyebrow">Shop by category</p>
          <h2 id="categories-heading">What are you looking for?</h2>
          <p>Pick a category and explore the full collection.</p>
        </div>

        <div className="category-icon-grid">
          {STORE_CATEGORIES.map((category) => (
            <CategoryIconCard key={category.slug} category={category} />
          ))}
        </div>
      </div>
    </section>
  );
}

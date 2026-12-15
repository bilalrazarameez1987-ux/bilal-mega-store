import { EditIcon, TrashIcon, MinusIcon, PlusIcon, BoxIcon } from "./admin-icons";
import { formatPrice } from "@/lib/products";
import { getStockStatus, type AdminProduct } from "@/lib/product-repository";

type ProductTableProps = {
  products: AdminProduct[];
  onEdit: (product: AdminProduct) => void;
  onDelete: (product: AdminProduct) => void;
  onStockChange: (id: string, stock: number) => void | Promise<unknown>;
  busy?: boolean;
};

const statusLabels: Record<string, string> = {
  "in-stock": "In Stock",
  "low-stock": "Low Stock",
  "out-of-stock": "Out of Stock",
};

const FALLBACK_IMAGE = "";

function normalizeAdminImageSrc(src: string): string {
  const value = src.trim();
  if (!value) return "";
  if (
    value.startsWith("/") ||
    value.startsWith("data:") ||
    value.startsWith("blob:") ||
    value.startsWith("http://") ||
    value.startsWith("https://")
  ) {
    return value;
  }
  return `/${value}`;
}

export function ProductTable({
  products,
  onEdit,
  onDelete,
  onStockChange,
  busy = false,
}: ProductTableProps) {
  if (products.length === 0) {
    return (
      <div className="admin-empty">
        <span className="admin-empty-icon"><BoxIcon className="admin-icon-large" /></span>
        <h2>No products found</h2>
        <p>Try changing your search or category filter, or add a new product.</p>
      </div>
    );
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU / ID</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock Qty</th>
            <th>Status</th>
            <th className="admin-actions-head">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const status = getStockStatus(product.stock);
            return (
              <tr key={product.id}>
                <td data-label="Product">
                  <div className="admin-product-cell">
                    <div className="admin-thumb">
                      {normalizeAdminImageSrc(product.image) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={normalizeAdminImageSrc(product.image)}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            if (!FALLBACK_IMAGE) {
                              event.currentTarget.style.display = "none";
                              return;
                            }
                            if (event.currentTarget.src !== new URL(FALLBACK_IMAGE, window.location.origin).toString()) {
                              event.currentTarget.src = FALLBACK_IMAGE;
                            }
                          }}
                        />
                      ) : (
                        <span aria-hidden="true">?</span>
                      )}
                    </div>
                    <div>
                      <strong>{product.name}</strong>
                      {product.featured && <span className="admin-featured-tag">Featured</span>}
                    </div>
                  </div>
                </td>
                <td data-label="SKU / ID"><span className="admin-sku">{product.sku || "—"}</span></td>
                <td data-label="Category">
                  <span className={`admin-category-badge admin-category-${product.category.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                    {product.category || "Uncategorized"}
                  </span>
                </td>
                <td data-label="Price">
                  <strong className="admin-price">{formatPrice(product.price)}</strong>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <s className="admin-compare-price">{formatPrice(product.compareAtPrice)}</s>
                  )}
                </td>
                <td data-label="Stock Qty">
                  <div className="admin-stock-stepper">
                    <button
                      type="button"
                      onClick={() => onStockChange(product.id, Math.max(0, product.stock - 1))}
                      disabled={busy}
                      aria-label={`Decrease stock for ${product.name}`}
                    >
                      <MinusIcon className="admin-icon" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={product.stock}
                      disabled={busy}
                      onChange={(event) =>
                        onStockChange(product.id, Math.max(0, Number(event.target.value) || 0))
                      }
                      aria-label={`Stock quantity for ${product.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => onStockChange(product.id, product.stock + 1)}
                      disabled={busy}
                      aria-label={`Increase stock for ${product.name}`}
                    >
                      <PlusIcon className="admin-icon" />
                    </button>
                  </div>
                </td>
                <td data-label="Status">
                  <span className={`admin-status ${status}`}>{statusLabels[status]}</span>
                </td>
                <td data-label="Actions">
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => onEdit(product)}
                      aria-label={`Edit ${product.name}`}
                      title="Edit product"
                    >
                      <EditIcon className="admin-icon" />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn admin-icon-btn-danger"
                      onClick={() => onDelete(product)}
                      aria-label={`Delete ${product.name}`}
                      title="Delete product"
                    >
                      <TrashIcon className="admin-icon" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

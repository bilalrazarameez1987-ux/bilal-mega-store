"use client";

import { BoxIcon, AlertIcon, DashboardIcon, EditIcon } from "./admin-icons";
import { FALLBACK_PRODUCT_IMAGE, formatPrice, normalizeImageSrc } from "@/lib/products";
import { getStockStatus, type AdminProduct } from "@/lib/product-repository";

type OverviewProps = {
  counts: { total: number; low: number; out: number; categories: number };
  attention: AdminProduct[];
  onEdit: (product: AdminProduct) => void;
  onViewProducts: () => void;
};

const statusLabels: Record<string, string> = {
  "low-stock": "Low stock",
  "out-of-stock": "Out of stock",
};

export function Overview({ counts, attention, onEdit, onViewProducts }: OverviewProps) {
  const stats = [
    { label: "Total products", value: counts.total, icon: BoxIcon, tone: "gold" },
    { label: "Low stock", value: counts.low, icon: AlertIcon, tone: "amber" },
    { label: "Out of stock", value: counts.out, icon: AlertIcon, tone: "red" },
    { label: "Categories", value: counts.categories, icon: DashboardIcon, tone: "blue" },
  ];

  return (
    <div className="admin-overview">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Overview</p>
          <h1>Dashboard</h1>
          <p>A quick look at your catalog health.</p>
        </div>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={onViewProducts}>
          View all products
        </button>
      </div>

      <div className="admin-stat-grid">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div className="admin-stat-card" key={label}>
            <span className={`admin-stat-icon tone-${tone}`}><Icon className="admin-icon" /></span>
            <div>
              <p>{label}</p>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Needs attention</h2>
            <p>Products with low or no stock remaining.</p>
          </div>
        </div>

        {attention.length === 0 ? (
          <div className="admin-empty-small">All products are well stocked. Nice work!</div>
        ) : (
          <div className="admin-attention-list">
            {attention.map((product) => {
              const status = getStockStatus(product.stock);
              return (
                <div className="admin-attention-row" key={product.id}>
                  <div className="admin-attention-thumb">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={normalizeImageSrc(product.image)}
                        alt=""
                        loading="lazy"
                        onError={(event) => {
                          if (!FALLBACK_PRODUCT_IMAGE) {
                            event.currentTarget.style.display = "none";
                            return;
                          }
                          const fallback = new URL(FALLBACK_PRODUCT_IMAGE, window.location.origin).toString();
                          if (event.currentTarget.src !== fallback) event.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                      />
                    ) : (
                      <span aria-hidden="true">?</span>
                    )}
                  </div>
                  <div className="admin-attention-info">
                    <strong>{product.name}</strong>
                    <span>{product.sku} · {formatPrice(product.price)}</span>
                  </div>
                  <span className={`admin-status ${status}`}>{statusLabels[status]}</span>
                  <span className="admin-attention-stock">{product.stock} left</span>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => onEdit(product)}
                    aria-label={`Edit ${product.name}`}
                  >
                    <EditIcon className="admin-icon" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

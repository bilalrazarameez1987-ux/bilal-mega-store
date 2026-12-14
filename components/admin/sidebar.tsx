import Link from "next/link";
import {
  DashboardIcon,
  BoxIcon,
  PlusIcon,
  CloseIcon,
  ArrowLeftIcon,
  ReceiptIcon,
  ImageIcon,
} from "./admin-icons";

export type AdminView = "overview" | "products" | "orders" | "banners";

type SidebarProps = {
  view: AdminView;
  open: boolean;
  counts: { total: number; low: number; out: number; categories: number };
  onNavigate: (view: AdminView) => void;
  onAddProduct: () => void;
  onClose: () => void;
  onLogout: () => void;
};

export function Sidebar({
  view,
  open,
  counts,
  onNavigate,
  onAddProduct,
  onClose,
  onLogout,
}: SidebarProps) {
  return (
    <>
      <div
        className={`admin-sidebar-overlay${open ? " is-visible" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`admin-sidebar${open ? " is-open" : ""}`}>
        <div className="admin-sidebar-head">
          <div className="admin-logo">
            <span aria-hidden="true">⌚</span>
            <div>
              <strong>Bilal Mega Store</strong>
              <small>Admin panel</small>
            </div>
          </div>
          <button
            type="button"
            className="admin-icon-btn admin-sidebar-close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <CloseIcon className="admin-icon" />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          <p className="admin-nav-label">Workspace</p>

          <button
            type="button"
            className={`admin-nav-item${view === "overview" ? " is-active" : ""}`}
            onClick={() => onNavigate("overview")}
            aria-current={view === "overview" ? "page" : undefined}
          >
            <DashboardIcon className="admin-icon" />
            <span>Dashboard / Overview</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${view === "products" ? " is-active" : ""}`}
            onClick={() => onNavigate("products")}
            aria-current={view === "products" ? "page" : undefined}
          >
            <BoxIcon className="admin-icon" />
            <span>Products</span>
            <span className="admin-nav-count">{counts.total}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${view === "orders" ? " is-active" : ""}`}
            onClick={() => onNavigate("orders")}
            aria-current={view === "orders" ? "page" : undefined}
          >
            <ReceiptIcon className="admin-icon" />
            <span>Orders</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${view === "banners" ? " is-active" : ""}`}
            onClick={() => onNavigate("banners")}
            aria-current={view === "banners" ? "page" : undefined}
          >
            <ImageIcon className="admin-icon" />
            <span>Homepage Banners</span>
          </button>

          <button type="button" className="admin-nav-item" onClick={onAddProduct}>
            <PlusIcon className="admin-icon" />
            <span>Add Product</span>
          </button>

          <p className="admin-nav-label admin-nav-label-spaced">At a glance</p>
          <div className="admin-sidebar-stats">
            <div><span>Low stock</span><strong>{counts.low}</strong></div>
            <div><span>Out of stock</span><strong>{counts.out}</strong></div>
            <div><span>Categories</span><strong>{counts.categories}</strong></div>
          </div>
        </nav>

        <div className="admin-sidebar-foot">
          <Link href="/" className="admin-back-link">
            <ArrowLeftIcon className="admin-icon" /> Back to store
          </Link>
          <button type="button" className="admin-logout-btn" onClick={onLogout}>
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}

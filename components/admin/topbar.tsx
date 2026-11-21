import {
  SearchIcon,
  ChevronDownIcon,
  PlusIcon,
  MenuIcon,
  DownloadIcon,
  UploadIcon,
  RefreshIcon,
} from "./admin-icons";

type TopbarProps = {
  compact?: boolean;
  search: string;
  onSearch: (value: string) => void;
  category: string;
  onCategory: (value: string) => void;
  categories: string[];
  onAddProduct: () => void;
  onOpenSidebar: () => void;
  onExport: () => void;
  onImport: () => void;
  onReset: () => void;
};

export function Topbar({
  compact = false,
  search,
  onSearch,
  category,
  onCategory,
  categories,
  onAddProduct,
  onOpenSidebar,
  onExport,
  onImport,
  onReset,
}: TopbarProps) {
  if (compact) {
    return (
      <header className="admin-topbar">
        <button
          type="button"
          className="admin-icon-btn admin-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <MenuIcon className="admin-icon" />
        </button>
        <strong className="admin-topbar-title">Orders</strong>
      </header>
    );
  }

  return (
    <header className="admin-topbar">
      <button
        type="button"
        className="admin-icon-btn admin-menu-btn"
        onClick={onOpenSidebar}
        aria-label="Open navigation"
      >
        <MenuIcon className="admin-icon" />
      </button>

      <label className="admin-search">
        <SearchIcon className="admin-icon" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by name, SKU or category..."
          aria-label="Search products"
        />
      </label>

      <label className="admin-select-wrap">
        <span className="sr-only">Filter by category</span>
        <select
          value={category}
          onChange={(event) => onCategory(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <ChevronDownIcon className="admin-icon admin-select-icon" />
      </label>

      <div className="admin-topbar-actions">
        <div className="admin-tool-group">
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onExport}
            aria-label="Export products as JSON"
            title="Export JSON"
          >
            <DownloadIcon className="admin-icon" />
          </button>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onImport}
            aria-label="Import products from JSON"
            title="Import JSON"
          >
            <UploadIcon className="admin-icon" />
          </button>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onReset}
            aria-label="Reset demo data"
            title="Reset demo data"
          >
            <RefreshIcon className="admin-icon" />
          </button>
        </div>

        <button type="button" className="admin-btn admin-btn-primary" onClick={onAddProduct}>
          <PlusIcon className="admin-icon" />
          <span>Add Product</span>
        </button>
      </div>
    </header>
  );
}

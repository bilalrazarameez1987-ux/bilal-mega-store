"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useProducts } from "@/components/product-provider";
import { readErrorMessage } from "@/lib/http-error";
import {
  CATEGORY_OPTIONS,
  getStockStatus,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";
import { Sidebar, type AdminView } from "./sidebar";
import { Topbar } from "./topbar";
import { Overview } from "./overview";
import { ProductTable } from "./product-table";
import { ProductFormDrawer } from "./product-form-drawer";
import { OrdersView } from "./orders-view";
import { BannerSlotsView } from "./banner-slots-view";
import { ConfirmDialog, type ConfirmState } from "./confirm-dialog";
import { AlertIcon, BoxIcon, CheckIcon } from "./admin-icons";

type ToastState = { message: string; tone: "success" | "error" };

export function AdminPanel() {
  const router = useRouter();
  const {
    products,
    categories,
    loading,
    error,
    isMutating,
    refresh,
    addProduct,
    updateProduct,
    deleteProduct,
    setStock,
    replaceProducts,
    resetDemoData,
  } = useProducts();

  const adminCategories = useMemo(() => {
    const used = new Set(products.map((product) => product.category));
    const extras = Array.from(used).filter(
      (category) => !CATEGORY_OPTIONS.includes(category as (typeof CATEGORY_OPTIONS)[number]),
    );
    return [...CATEGORY_OPTIONS, ...extras];
  }, [products]);

  const [view, setView] = useState<AdminView>("products");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [formProduct, setFormProduct] = useState<AdminProduct | "new" | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function showToast(message: string, tone: ToastState["tone"] = "success") {
    setToast({ message, tone });
  }

  const counts = useMemo(() => {
    const low = products.filter((product) => getStockStatus(product.stock) === "low-stock").length;
    const out = products.filter((product) => getStockStatus(product.stock) === "out-of-stock").length;
    return {
      total: products.length,
      low,
      out,
      categories: new Set(products.map((product) => product.category)).size,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesSearch =
        !query ||
        [product.name, product.sku, product.category]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const attentionProducts = useMemo(
    () =>
      products.filter((product) => {
        const status = getStockStatus(product.stock);
        return status === "low-stock" || status === "out-of-stock";
      }),
    [products],
  );

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  }

  function openAdd() {
    setFormProduct("new");
    setSidebarOpen(false);
  }

  async function handleSave(input: ProductInput, id?: string) {
    try {
      if (id) {
        await updateProduct(id, input);
        showToast("Product updated successfully.");
      } else {
        await addProduct(input);
        showToast("Product added successfully.");
      }
      setFormProduct(null);
    } catch (caught) {
      showToast(readErrorMessage(caught, "Could not save product."), "error");
    }
  }

  function handleDelete(product: AdminProduct) {
    setConfirm({
      title: "Delete this product?",
      message: `“${product.name}” will be removed from your catalog. This cannot be undone.`,
      confirmLabel: "Delete product",
      danger: true,
      onConfirm: async () => {
        try {
          await deleteProduct(product.id);
          showToast("Product deleted.");
        } catch (caught) {
          showToast(readErrorMessage(caught, "Could not delete product."), "error");
        }
      },
    });
  }

  function handleReset() {
    setConfirm({
      title: "Reset demo data?",
      message: "All current products will be replaced with the original sample catalog.",
      confirmLabel: "Reset data",
      danger: true,
      onConfirm: async () => {
        try {
          await resetDemoData();
          showToast("Demo data restored.");
        } catch (caught) {
          showToast(readErrorMessage(caught, "Could not reset products."), "error");
        }
      },
    });
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(products, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bilal-mega-store-products-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${products.length} products.`);
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Not an array");
      if (parsed.length === 0) throw new Error("No products");

      setConfirm({
        title: "Import products?",
        message: `This will replace your current ${products.length} products with ${parsed.length} imported products.`,
        confirmLabel: "Import products",
        onConfirm: async () => {
          try {
            const imported = await replaceProducts(parsed);
            showToast(`${imported.length} products imported.`);
          } catch (caught) {
            showToast(readErrorMessage(caught, "Could not import products."), "error");
          }
        },
      });
    } catch {
      showToast("Import failed — please choose a valid product JSON file.", "error");
    }
  }

  return (
    <div className="admin-shell">
      <Sidebar
        view={view}
        open={sidebarOpen}
        counts={counts}
        onNavigate={(next) => {
          setView(next);
          setSidebarOpen(false);
        }}
        onAddProduct={openAdd}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="admin-main">
        <Topbar
          compact={view === "orders" || view === "banners"}
          search={search}
          onSearch={setSearch}
          category={category}
          onCategory={setCategory}
          categories={adminCategories}
          onAddProduct={openAdd}
          onOpenSidebar={() => setSidebarOpen(true)}
          onExport={handleExport}
          onImport={() => importRef.current?.click()}
          onReset={handleReset}
        />

        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          className="sr-only"
          aria-label="Import products JSON file"
        />

        <main className="admin-content">
          {error && view !== "orders" && !(view === "products" && products.length === 0) ? (
            <div className="admin-alert" role="alert">
              <span>{error}</span>
              <button type="button" className="admin-alert-retry" onClick={() => void refresh()}>
                Retry
              </button>
            </div>
          ) : null}

          {view === "overview" ? (
            <Overview
              counts={counts}
              attention={attentionProducts}
              onEdit={(product) => setFormProduct(product)}
              onViewProducts={() => setView("products")}
            />
          ) : view === "orders" ? (
            <OrdersView />
          ) : view === "banners" ? (
            <BannerSlotsView onNotify={showToast} />
          ) : (
            <div className="admin-products-view">
              <div className="admin-page-head">
                <div>
                  <p className="admin-eyebrow">Catalog</p>
                  <h1>Products</h1>
                  <p>Manage your listings, pricing and stock in one place.</p>
                </div>
                <span className="admin-results-pill">
                  Showing {filteredProducts.length} of {products.length}
                </span>
              </div>

              <section className="admin-panel admin-table-panel">
                {loading && products.length === 0 ? (
                  <div className="admin-empty-small">Loading products...</div>
                ) : error && products.length === 0 ? (
                  <div className="admin-empty">
                    <span className="admin-empty-icon"><BoxIcon className="admin-icon-large" /></span>
                    <h2>Could not load products</h2>
                    <p>{error}</p>
                    <button type="button" className="admin-btn admin-btn-primary" onClick={() => void refresh()}>
                      Try again
                    </button>
                  </div>
                ) : (
                  <ProductTable
                    products={filteredProducts}
                    onEdit={(product) => setFormProduct(product)}
                    onDelete={handleDelete}
                    onStockChange={setStock}
                    busy={isMutating}
                  />
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {formProduct !== null && (
        <ProductFormDrawer
          key={formProduct === "new" ? "new" : formProduct.id}
          product={formProduct === "new" ? null : formProduct}
          categories={adminCategories}
          saving={isMutating}
          onClose={() => setFormProduct(null)}
          onSave={handleSave}
          onNotify={showToast}
        />
      )}

      {confirm && <ConfirmDialog state={confirm} onClose={() => setConfirm(null)} />}

      {toast && (
        <div
          className={`admin-toast${toast.tone === "error" ? " is-error" : ""}`}
          role={toast.tone === "error" ? "alert" : "status"}
          aria-live={toast.tone === "error" ? "assertive" : "polite"}
        >
          {toast.tone === "error" ? <AlertIcon className="admin-icon" /> : <CheckIcon className="admin-icon" />}
          {toast.message}
        </div>
      )}
    </div>
  );
}

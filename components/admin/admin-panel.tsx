"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useProducts } from "@/components/product-provider";
import { Sidebar, type AdminView } from "./sidebar";
import { Topbar } from "./topbar";
import { Overview } from "./overview";
import { ProductTable } from "./product-table";
import { ProductFormDrawer } from "./product-form-drawer";
import { ConfirmDialog, type ConfirmState } from "./confirm-dialog";
import { CheckIcon } from "./admin-icons";
import {
  getStockStatus,
  normalizeProduct,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";

export function AdminPanel() {
  const router = useRouter();
  const {
    products,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    setStock,
    replaceProducts,
    resetDemoData,
  } = useProducts();

  const [view, setView] = useState<AdminView>("products");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [formProduct, setFormProduct] = useState<AdminProduct | "new" | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  function handleSave(input: ProductInput, id?: string) {
    if (id) {
      updateProduct(id, input);
      setToast("Product updated successfully.");
    } else {
      addProduct(input);
      setToast("Product added successfully.");
    }
    setFormProduct(null);
  }

  function handleDelete(product: AdminProduct) {
    setConfirm({
      title: "Delete this product?",
      message: `“${product.name}” will be removed from your catalog. This cannot be undone.`,
      confirmLabel: "Delete product",
      danger: true,
      onConfirm: () => {
        deleteProduct(product.id);
        setToast("Product deleted.");
      },
    });
  }

  function handleReset() {
    setConfirm({
      title: "Reset demo data?",
      message: "All current products will be replaced with the original sample catalog.",
      confirmLabel: "Reset data",
      danger: true,
      onConfirm: () => {
        resetDemoData();
        setToast("Demo data restored.");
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
    setToast(`Exported ${products.length} products.`);
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Not an array");

      const imported = parsed
        .map(normalizeProduct)
        .filter((product): product is AdminProduct => product !== null);

      if (imported.length === 0) throw new Error("No valid products");

      setConfirm({
        title: "Import products?",
        message: `This will replace your current ${products.length} products with ${imported.length} imported products.`,
        confirmLabel: "Import products",
        onConfirm: () => {
          replaceProducts(imported);
          setToast(`${imported.length} products imported.`);
        },
      });
    } catch {
      setToast("Import failed — please choose a valid product JSON file.");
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
          search={search}
          onSearch={setSearch}
          category={category}
          onCategory={setCategory}
          categories={categories}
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
          {view === "overview" ? (
            <Overview
              counts={counts}
              attention={attentionProducts}
              onEdit={(product) => setFormProduct(product)}
              onViewProducts={() => setView("products")}
            />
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
                <ProductTable
                  products={filteredProducts}
                  onEdit={(product) => setFormProduct(product)}
                  onDelete={handleDelete}
                  onStockChange={setStock}
                />
              </section>
            </div>
          )}
        </main>
      </div>

      {formProduct !== null && (
        <ProductFormDrawer
          key={formProduct === "new" ? "new" : formProduct.id}
          product={formProduct === "new" ? null : formProduct}
          categories={categories}
          onClose={() => setFormProduct(null)}
          onSave={handleSave}
          onNotify={setToast}
        />
      )}

      {confirm && <ConfirmDialog state={confirm} onClose={() => setConfirm(null)} />}

      {toast && (
        <div className="admin-toast" role="status" aria-live="polite">
          <CheckIcon className="admin-icon" />
          {toast}
        </div>
      )}
    </div>
  );
}

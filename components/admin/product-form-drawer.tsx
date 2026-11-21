"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CloseIcon, ImageIcon, UploadIcon } from "./admin-icons";
import {
  createEmptyProduct,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";

type Errors = Partial<Record<"name" | "price" | "stock" | "category", string>>;

type ProductFormDrawerProps = {
  product: AdminProduct | null;
  categories: string[];
  saving?: boolean;
  onClose: () => void;
  onSave: (input: ProductInput, id?: string) => Promise<void> | void;
  onNotify: (message: string) => void;
};

function toInput(product: AdminProduct | null): ProductInput {
  if (!product) return createEmptyProduct();
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = product;
  return rest;
}

export function ProductFormDrawer({
  product,
  categories,
  saving = false,
  onClose,
  onSave,
  onNotify,
}: ProductFormDrawerProps) {
  const [form, setForm] = useState<ProductInput>(() => toInput(product));
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    setForm(toInput(product));
    setErrors({});
  }, [product]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function update<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update("image", String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors: Errors = {};
    if (!form.name.trim()) nextErrors.name = "Product name is required.";
    if (!Number.isFinite(form.price) || form.price <= 0) {
      nextErrors.price = "Price must be greater than 0.";
    }
    if (!Number.isInteger(form.stock) || form.stock < 0) {
      nextErrors.stock = "Stock must be a whole number of 0 or more.";
    }
    if (!form.category.trim()) nextErrors.category = "Choose or type a category.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      onNotify("Please fix the highlighted fields.");
      return;
    }

    const cleaned: ProductInput = {
      ...form,
      name: form.name.trim(),
      sku: form.sku.trim() || `AH-${Date.now().toString(36).toUpperCase()}`,
      category: form.category.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      compareAtPrice:
        form.compareAtPrice && form.compareAtPrice > 0 ? form.compareAtPrice : null,
      stock: Math.floor(form.stock),
      price: Number(form.price),
    };

    await onSave(cleaned, product?.id);
  }

  return (
    <div className="admin-drawer-layer">
      <div className="admin-drawer-backdrop" onClick={onClose} aria-hidden="true" />

      <aside
        className="admin-form-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-form-title"
      >
        <div className="admin-form-head">
          <div>
            <p className="admin-eyebrow">{product ? "Edit product" : "New product"}</p>
            <h2 id="admin-form-title">{product ? "Update product" : "Add a product"}</h2>
          </div>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onClose}
            aria-label="Close product form"
            autoFocus
          >
            <CloseIcon className="admin-icon" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="admin-form-body" noValidate>
          <div className="admin-form-section">
            <h3>Basic information</h3>

            <label className="admin-field">
              <span>Product name <em>*</em></span>
              <input
                type="text"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="e.g. Premium Couple Watch – Silver Dial"
                className={errors.name ? "has-error" : ""}
              />
              {errors.name && <small className="admin-error">{errors.name}</small>}
            </label>

            <label className="admin-field">
              <span>Brand</span>
              <input
                type="text"
                value={form.brand}
                onChange={(event) => update("brand", event.target.value)}
                placeholder="AL HERMAIN"
                maxLength={100}
              />
            </label>

            <div className="admin-field-grid">
              <label className="admin-field">
                <span>Category <em>*</em></span>
                <input
                  type="text"
                  list="admin-category-options"
                  value={form.category}
                  onChange={(event) => update("category", event.target.value)}
                  placeholder="Pick or type a category"
                  className={errors.category ? "has-error" : ""}
                />
                <datalist id="admin-category-options">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
                {errors.category && <small className="admin-error">{errors.category}</small>}
              </label>

              <label className="admin-field">
                <span>SKU / ID</span>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(event) => update("sku", event.target.value)}
                  placeholder="Auto-generated if blank"
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Short description</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="A short, customer-friendly product summary..."
              />
            </label>
          </div>

          <div className="admin-form-section">
            <h3>Pricing &amp; inventory</h3>
            <div className="admin-field-grid admin-field-grid-3">
              <label className="admin-field">
                <span>Price (Rs.) <em>*</em></span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={(event) => update("price", Number(event.target.value))}
                  className={errors.price ? "has-error" : ""}
                />
                {errors.price && <small className="admin-error">{errors.price}</small>}
              </label>

              <label className="admin-field">
                <span>Compare-at price</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.compareAtPrice ?? ""}
                  onChange={(event) =>
                    update("compareAtPrice", event.target.value === "" ? null : Number(event.target.value))
                  }
                  placeholder="Optional"
                />
              </label>

              <label className="admin-field">
                <span>Stock quantity <em>*</em></span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) => update("stock", Number(event.target.value))}
                  className={errors.stock ? "has-error" : ""}
                />
                {errors.stock && <small className="admin-error">{errors.stock}</small>}
              </label>
            </div>

            <label className="admin-toggle-row">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) => update("featured", event.target.checked)}
              />
              <span className="admin-toggle-track" aria-hidden="true" />
              <span>
                <strong>Featured product</strong>
                <small>Show a “Featured” badge on the storefront.</small>
              </span>
            </label>
          </div>

          <div className="admin-form-section">
            <h3>Product image</h3>

            <div className="admin-image-preview">
              {form.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.image} alt="Product preview" />
              ) : (
                <span className="admin-image-placeholder">
                  <ImageIcon className="admin-icon-large" />
                  No image selected
                </span>
              )}
            </div>

            <label className="admin-field">
              <span>Image URL</span>
              <input
                type="text"
                value={form.image.startsWith("data:") ? "" : form.image}
                onChange={(event) => update("image", event.target.value)}
                placeholder="/images/watch-silver.jpeg or https://..."
              />
              {form.image.startsWith("data:") && (
                <small className="admin-hint">Local upload selected. Clearing this field removes it.</small>
              )}
            </label>

            <label className="admin-upload-btn">
              <UploadIcon className="admin-icon" />
              Upload local image
              <input type="file" accept="image/*" onChange={handleFile} />
            </label>
          </div>

          <div className="admin-form-footer">
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? "Saving..." : product ? "Save changes" : "Add product"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

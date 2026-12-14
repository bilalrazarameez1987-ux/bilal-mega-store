"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { CloseIcon, ImageIcon, UploadIcon } from "./admin-icons";
import {
  CATEGORY_OPTIONS,
  createEmptyProduct,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";

type Errors = Partial<Record<"name" | "price" | "stock" | "category", string>>;

// Uploads travel inside a JSON request body and are stored as text in Postgres.
// Keep them small so phone photos always save, even on mobile data.
const MAX_DATA_URL_LENGTH = 700_000;
const MAX_IMAGE_DIMENSION = 1400;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image."));
    image.src = src;
  });
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Some formats (for example HEIC outside Safari) cannot be decoded here.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL("image/webp", quality);
  // Browsers without WebP encoding silently return PNG, which is far too large.
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
}

/** Resizes and compresses photos so the upload always fits the API limit. */
async function prepareImage(file: File): Promise<string> {
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Photo is larger than 25 MB. Please choose a smaller image.");
  }

  // Small files can be sent as-is without re-encoding.
  if (file.size <= 500_000) {
    const dataUrl = await readAsDataUrl(file);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }

  const decoded = await decodeImage(file);
  try {
    if (!decoded.width || !decoded.height) throw new Error("Invalid image.");

    let scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(decoded.width, decoded.height));
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process image.");

      // JPEG has no transparency; a white background avoids black edges.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(decoded.source, 0, 0, width, height);

      for (const quality of [0.85, 0.75, 0.65, 0.55, 0.45]) {
        const compressed = encodeCanvas(canvas, quality);
        if (compressed.length <= MAX_DATA_URL_LENGTH) return compressed;
      }

      scale *= 0.7;
    }
  } finally {
    decoded.release();
  }

  throw new Error("Could not compress that photo. Please try a JPG or PNG image.");
}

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
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file (JPG, PNG or WebP).");
      input.value = "";
      return;
    }

    setProcessing(true);
    try {
      update("image", await prepareImage(file));
    } catch (error) {
      onNotify(
        error instanceof Error && error.message
          ? error.message
          : "Could not read that image. Please try another photo.",
      );
    } finally {
      setProcessing(false);
      input.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || processing) return;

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
                <select
                  value={form.category}
                  onChange={(event) => update("category", event.target.value)}
                  className={errors.category ? "has-error" : ""}
                >
                  <option value="">Select category</option>
                  {form.category &&
                  !CATEGORY_OPTIONS.includes(form.category as (typeof CATEGORY_OPTIONS)[number]) ? (
                    <option value={form.category}>{form.category} (current)</option>
                  ) : null}
                  {CATEGORY_OPTIONS.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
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
                <img
                  src={form.image}
                  alt="Product preview"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                    const placeholder = event.currentTarget.nextElementSibling as HTMLElement | null;
                    if (placeholder) placeholder.style.display = "flex";
                  }}
                />
              ) : null}
              <span
                className="admin-image-placeholder"
                style={{ display: form.image ? "none" : "flex" }}
              >
                <ImageIcon className="admin-icon-large" />
                No image selected
              </span>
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

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
            <button
              type="button"
              className="admin-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={processing || saving}
            >
              <UploadIcon className="admin-icon" />
              {processing ? "Processing photo…" : "Upload local image"}
            </button>
            <small className="admin-hint">
              JPG, PNG or WebP. Large phone photos are compressed automatically.
            </small>
          </div>

          <div className="admin-form-footer">
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={saving || processing}
            >
              {saving ? "Saving..." : product ? "Save changes" : "Add product"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

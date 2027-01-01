"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { CloseIcon, ImageIcon, UploadIcon } from "./admin-icons";
import {
  CATEGORY_OPTIONS,
  createEmptyProduct,
  type AdminProduct,
  type ProductInput,
} from "@/lib/product-repository";
import {
  CATEGORY_NAME_BY_SLUG,
  CLOTHING_FITS,
  CLOTHING_SIZES,
  HEADPHONE_TYPES,
  RING_MATERIALS,
  SHOE_STYLES,
  WATCH_MOVEMENTS,
  WATCH_STRAP_MATERIALS,
  normalizeCategorySlug,
  type CategorySlug,
  type ProductAttributes,
} from "@/lib/catalog";

type Errors = Partial<
  Record<
    | "name"
    | "price"
    | "stock"
    | "category"
    | "strapMaterial"
    | "movement"
    | "material"
    | "ringSize"
    | "headphoneType"
    | "sizes"
    | "genderFit"
    | "shoeSize"
    | "style",
    string
  >
>;

// Uploads travel inside a JSON request body and are stored as text in Postgres.
// Keep them small so phone photos always save, even on mobile data / serverless limits.
const MAX_DATA_URL_LENGTH = 500_000;
const MAX_IMAGE_DIMENSION = 1400;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

const CATEGORY_META: Record<CategorySlug, { label: string; hint: string; icon: string }> = {
  watches: { label: "Watches", hint: "Strap & movement", icon: "⌚" },
  rings: { label: "Rings", hint: "Material & size", icon: "💍" },
  headphones: { label: "Headphones", hint: "Audio type", icon: "🎧" },
  clothes: { label: "Clothes", hint: "Sizes & fit", icon: "👕" },
  shoes: { label: "Shoes", hint: "Size & style", icon: "👟" },
  "attar-perfume": { label: "Attar & Perfume", hint: "Fragrance details", icon: "🧴" },
};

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
  onNotify: (message: string, tone?: "success" | "error") => void;
};

function toInput(product: AdminProduct | null): ProductInput {
  if (!product) return createEmptyProduct();
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = product;
  const categorySlug = normalizeCategorySlug(rest.category);
  return {
    ...rest,
    category: categorySlug ? CATEGORY_NAME_BY_SLUG[categorySlug] : "",
    attributes: categorySlug ? rest.attributes ?? {} : {},
  };
}

function sanitizeAttributesForCategory(
  categorySlug: CategorySlug | null,
  attributes: ProductAttributes,
): ProductAttributes {
  switch (categorySlug) {
    case "watches":
      return {
        ...(attributes.strapMaterial ? { strapMaterial: attributes.strapMaterial } : {}),
        ...(attributes.movement ? { movement: attributes.movement } : {}),
      };
    case "rings":
      return {
        ...(attributes.material ? { material: attributes.material } : {}),
        ...(attributes.ringSize?.trim() ? { ringSize: attributes.ringSize.trim() } : {}),
      };
    case "headphones":
      return {
        ...(attributes.headphoneType ? { headphoneType: attributes.headphoneType } : {}),
      };
    case "clothes":
      return {
        ...(attributes.sizes && attributes.sizes.length > 0 ? { sizes: attributes.sizes } : {}),
        ...(attributes.genderFit ? { genderFit: attributes.genderFit } : {}),
      };
    case "shoes":
      return {
        ...(attributes.shoeSize?.trim() ? { shoeSize: attributes.shoeSize.trim() } : {}),
        ...(attributes.style ? { style: attributes.style } : {}),
      };
    default:
      return {};
  }
}

export function ProductFormDrawer({
  product,
  categories: _categories,
  saving = false,
  onClose,
  onSave,
  onNotify,
}: ProductFormDrawerProps) {
  const [form, setForm] = useState<ProductInput>(() => toInput(product));
  const [errors, setErrors] = useState<Errors>({});
  const [processing, setProcessing] = useState(false);
  const submittingRef = useRef(false);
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

  function updateAttribute<K extends keyof ProductAttributes>(key: K, value: ProductAttributes[K]) {
    setForm((previous) => ({
      ...previous,
      attributes: { ...(previous.attributes ?? {}), [key]: value },
    }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function selectCategory(categoryName: string) {
    const nextSlug = normalizeCategorySlug(categoryName);
    setForm((previous) => {
      const previousSlug = normalizeCategorySlug(previous.category);
      // Cleanly reset category-specific fields when switching categories.
      const nextAttributes = previousSlug === nextSlug ? previous.attributes ?? {} : {};
      return {
        ...previous,
        category: categoryName,
        attributes: nextAttributes,
      };
    });
    setErrors({});
  }

  function toggleClothingSize(size: "S" | "M" | "L" | "XL") {
    setForm((previous) => {
      const current = previous.attributes?.sizes ?? [];
      const next = current.includes(size)
        ? current.filter((entry) => entry !== size)
        : [...current, size];
      // Keep a stable display order.
      const ordered = (["S", "M", "L", "XL"] as const).filter((entry) => next.includes(entry));
      return {
        ...previous,
        attributes: { ...(previous.attributes ?? {}), sizes: ordered },
      };
    });
    setErrors((previous) => ({ ...previous, sizes: undefined }));
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file (JPG, PNG or WebP).", "error");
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
        "error",
      );
    } finally {
      setProcessing(false);
      input.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || processing || submittingRef.current) return;

    const nextErrors: Errors = {};
    const categorySlug = normalizeCategorySlug(form.category);

    if (!form.name.trim()) nextErrors.name = "Product name is required.";
    if (!Number.isFinite(form.price) || form.price <= 0) {
      nextErrors.price = "Price must be greater than 0.";
    }
    if (!Number.isInteger(form.stock) || form.stock < 0) {
      nextErrors.stock = "Stock must be a whole number of 0 or more.";
    }
    if (!categorySlug) {
      nextErrors.category = "Please select a product category before uploading.";
    }

    // Category-specific required attribute validation (ensures storefront filters work).
    const attrs = form.attributes ?? {};
    if (categorySlug === "watches") {
      if (!attrs.strapMaterial) nextErrors.strapMaterial = "Select a strap material.";
      if (!attrs.movement) nextErrors.movement = "Select a movement type.";
    } else if (categorySlug === "rings") {
      if (!attrs.material) nextErrors.material = "Select a ring material.";
      if (!attrs.ringSize?.trim()) nextErrors.ringSize = "Enter a ring size.";
    } else if (categorySlug === "headphones") {
      if (!attrs.headphoneType) nextErrors.headphoneType = "Select a headphone type.";
    } else if (categorySlug === "clothes") {
      if (!attrs.sizes || attrs.sizes.length === 0) nextErrors.sizes = "Select at least one available size.";
      if (!attrs.genderFit) nextErrors.genderFit = "Select a fit.";
    } else if (categorySlug === "shoes") {
      if (!attrs.shoeSize?.trim()) nextErrors.shoeSize = "Enter a shoe size.";
      if (!attrs.style) nextErrors.style = "Select a shoe style.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      onNotify(nextErrors.category ?? "Please fix the highlighted fields.", "error");
      return;
    }

    const cleaned: ProductInput = {
      ...form,
      name: form.name.trim(),
      sku: form.sku.trim() || `AH-${Date.now().toString(36).toUpperCase()}`,
      category: categorySlug ? CATEGORY_NAME_BY_SLUG[categorySlug] : form.category.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      compareAtPrice:
        form.compareAtPrice && form.compareAtPrice > 0 ? form.compareAtPrice : null,
      stock: Math.floor(form.stock),
      price: Number(form.price),
      attributes: sanitizeAttributesForCategory(categorySlug, attrs),
    };

    submittingRef.current = true;
    try {
      await onSave(cleaned, product?.id);
    } finally {
      submittingRef.current = false;
    }
  }

  const selectedSlug = normalizeCategorySlug(form.category);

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
            <div className="admin-section-title-row">
              <h3>Category <em className="admin-required-mark">*</em></h3>
              <span className="admin-section-note">Choose where this product appears</span>
            </div>
            <p className="admin-field-help">
              Select one store category. The product will only appear in that store and its filters.
            </p>

            <div
              className={`admin-category-picker${errors.category ? " has-error" : ""}`}
              role="radiogroup"
              aria-label="Product category"
              aria-invalid={Boolean(errors.category)}
            >
              {CATEGORY_OPTIONS.map((categoryName) => {
                const slug = normalizeCategorySlug(categoryName) as CategorySlug;
                const meta = CATEGORY_META[slug];
                const active = form.category === categoryName;
                return (
                  <button
                    key={categoryName}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`admin-category-option${active ? " is-active" : ""}`}
                    onClick={() => selectCategory(categoryName)}
                  >
                    <span className="admin-category-option-icon" aria-hidden="true">{meta.icon}</span>
                    <span className="admin-category-option-body">
                      <strong>{meta.label}</strong>
                      <small>{meta.hint}</small>
                    </span>
                    <span className="admin-category-option-check" aria-hidden="true">
                      {active ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.category && <small className="admin-error">{errors.category}</small>}
          </div>

          {selectedSlug && selectedSlug !== "attar-perfume" && (
            <div className="admin-form-section admin-form-section-accent">
              <div className="admin-section-title-row">
                <h3>{CATEGORY_META[selectedSlug].label} details</h3>
                <span className="admin-category-badge-inline">{CATEGORY_META[selectedSlug].label}</span>
              </div>
              <p className="admin-field-help">
                These fields power the filters on the {CATEGORY_META[selectedSlug].label.toLowerCase()} store page.
              </p>

              {selectedSlug === "watches" && (
                <div className="admin-field-grid">
                  <label className="admin-field">
                    <span>Strap material <em>*</em></span>
                    <select
                      value={form.attributes?.strapMaterial ?? ""}
                      onChange={(event) =>
                        updateAttribute("strapMaterial", (event.target.value || undefined) as ProductAttributes["strapMaterial"])
                      }
                      className={errors.strapMaterial ? "has-error" : ""}
                    >
                      <option value="">Select strap material</option>
                      {WATCH_STRAP_MATERIALS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors.strapMaterial && <small className="admin-error">{errors.strapMaterial}</small>}
                  </label>

                  <label className="admin-field">
                    <span>Movement <em>*</em></span>
                    <select
                      value={form.attributes?.movement ?? ""}
                      onChange={(event) =>
                        updateAttribute("movement", (event.target.value || undefined) as ProductAttributes["movement"])
                      }
                      className={errors.movement ? "has-error" : ""}
                    >
                      <option value="">Select movement</option>
                      {WATCH_MOVEMENTS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors.movement && <small className="admin-error">{errors.movement}</small>}
                  </label>
                </div>
              )}

              {selectedSlug === "rings" && (
                <div className="admin-field-grid">
                  <label className="admin-field">
                    <span>Material <em>*</em></span>
                    <select
                      value={form.attributes?.material ?? ""}
                      onChange={(event) =>
                        updateAttribute("material", (event.target.value || undefined) as ProductAttributes["material"])
                      }
                      className={errors.material ? "has-error" : ""}
                    >
                      <option value="">Select material</option>
                      {RING_MATERIALS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors.material && <small className="admin-error">{errors.material}</small>}
                  </label>

                  <label className="admin-field">
                    <span>Ring size <em>*</em></span>
                    <input
                      type="text"
                      value={form.attributes?.ringSize ?? ""}
                      onChange={(event) => updateAttribute("ringSize", event.target.value)}
                      placeholder="e.g. 7, 18, Adjustable"
                      className={errors.ringSize ? "has-error" : ""}
                    />
                    {errors.ringSize && <small className="admin-error">{errors.ringSize}</small>}
                  </label>
                </div>
              )}

              {selectedSlug === "headphones" && (
                <label className="admin-field">
                  <span>Type <em>*</em></span>
                  <select
                    value={form.attributes?.headphoneType ?? ""}
                    onChange={(event) =>
                      updateAttribute("headphoneType", (event.target.value || undefined) as ProductAttributes["headphoneType"])
                    }
                    className={errors.headphoneType ? "has-error" : ""}
                  >
                    <option value="">Select headphone type</option>
                    {HEADPHONE_TYPES.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  {errors.headphoneType && <small className="admin-error">{errors.headphoneType}</small>}
                </label>
              )}

              {selectedSlug === "clothes" && (
                <div className="admin-field-stack">
                  <div className="admin-field">
                    <span>Available sizes <em>*</em></span>
                    <div className={`admin-size-pills${errors.sizes ? " has-error" : ""}`} role="group" aria-label="Available sizes">
                      {CLOTHING_SIZES.map((size) => {
                        const active = (form.attributes?.sizes ?? []).includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            className={`admin-size-pill${active ? " is-active" : ""}`}
                            aria-pressed={active}
                            onClick={() => toggleClothingSize(size)}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                    {errors.sizes && <small className="admin-error">{errors.sizes}</small>}
                  </div>

                  <label className="admin-field">
                    <span>Gender / Fit <em>*</em></span>
                    <select
                      value={form.attributes?.genderFit ?? ""}
                      onChange={(event) =>
                        updateAttribute("genderFit", (event.target.value || undefined) as ProductAttributes["genderFit"])
                      }
                      className={errors.genderFit ? "has-error" : ""}
                    >
                      <option value="">Select fit</option>
                      {CLOTHING_FITS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors.genderFit && <small className="admin-error">{errors.genderFit}</small>}
                  </label>
                </div>
              )}

              {selectedSlug === "shoes" && (
                <div className="admin-field-grid">
                  <label className="admin-field">
                    <span>Shoe size <em>*</em></span>
                    <input
                      type="text"
                      value={form.attributes?.shoeSize ?? ""}
                      onChange={(event) => updateAttribute("shoeSize", event.target.value)}
                      placeholder="e.g. 40, 42, 44"
                      className={errors.shoeSize ? "has-error" : ""}
                    />
                    {errors.shoeSize && <small className="admin-error">{errors.shoeSize}</small>}
                  </label>

                  <label className="admin-field">
                    <span>Style <em>*</em></span>
                    <select
                      value={form.attributes?.style ?? ""}
                      onChange={(event) =>
                        updateAttribute("style", (event.target.value || undefined) as ProductAttributes["style"])
                      }
                      className={errors.style ? "has-error" : ""}
                    >
                      <option value="">Select style</option>
                      {SHOE_STYLES.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors.style && <small className="admin-error">{errors.style}</small>}
                  </label>
                </div>
              )}
            </div>
          )}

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
                <span>SKU / ID</span>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(event) => update("sku", event.target.value)}
                  placeholder="Auto-generated if blank"
                />
              </label>
              <div className="admin-field">
                <span>Store category</span>
                <div className="admin-readonly-pill" aria-live="polite">
                  {selectedSlug ? CATEGORY_META[selectedSlug].label : "Not selected yet"}
                </div>
              </div>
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
                value={form.image.startsWith("data:") || form.image.startsWith("/api/product-image/") ? "" : form.image}
                onChange={(event) => update("image", event.target.value)}
                placeholder="/images/watch-silver.jpeg or https://..."
              />
              {form.image.startsWith("data:") && (
                <small className="admin-hint">Local upload selected. Clearing this field removes it.</small>
              )}
              {form.image.startsWith("/api/product-image/") && (
                <small className="admin-hint">Current saved image is shown above. Upload a new image or paste a URL to replace it.</small>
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
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="admin-upload-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing || saving}
              >
                <UploadIcon className="admin-icon" />
                {processing ? "Processing photo..." : "Upload local image"}
              </button>
              {form.image ? (
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => update("image", "")}
                  disabled={processing || saving}
                >
                  Remove image
                </button>
              ) : null}
            </div>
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

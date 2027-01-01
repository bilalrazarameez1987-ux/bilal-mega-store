import { ensureDatabase, seedProducts } from "./db";
import { HttpError } from "./http-error";
import { CATEGORY_NAME_BY_SLUG, normalizeCategoryName, normalizeCategorySlug } from "./catalog";
import {
  DEFAULT_PRODUCTS,
  createId,
  normalizeAttributes,
  type AdminProduct,
  type ProductInput,
} from "./product-repository";

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  category: string;
  price: number | string;
  compare_at_price: number | string | null;
  stock: number | string;
  image: string | null;
  description: string | null;
  featured: boolean;
  rating: number | string;
  reviews: number | string;
  features: unknown;
  attributes: unknown;
  created_at: string | Date;
  updated_at: string | Date;
};

const PRODUCT_FIELDS = [
  "sku",
  "name",
  "brand",
  "category",
  "price",
  "compareAtPrice",
  "stock",
  "image",
  "description",
  "featured",
  "rating",
  "reviews",
  "features",
  "attributes",
] as const satisfies readonly (keyof ProductInput)[];

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, `${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function readText(
  value: unknown,
  { label, max, fallback = "", required = false }: {
    label: string;
    max: number;
    fallback?: string;
    required?: boolean;
  },
): string {
  if (typeof value !== "string") {
    if (required) throw new HttpError(400, `${label} is required.`);
    return fallback;
  }
  const text = value.trim().slice(0, max);
  if (required && !text) throw new HttpError(400, `${label} is required.`);
  return text || fallback;
}

function readNumber(
  value: unknown,
  { label, min = 0, max = Number.MAX_SAFE_INTEGER, integer = false }: {
    label: string;
    min?: number;
    max?: number;
    integer?: boolean;
  },
): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) throw new HttpError(400, `${label} must be a number.`);
  if (integer && !Number.isInteger(number)) {
    throw new HttpError(400, `${label} must be a whole number.`);
  }
  if (number < min || number > max) {
    throw new HttpError(400, `${label} must be between ${min} and ${max}.`);
  }
  return number;
}

function readNullableNumber(value: unknown, label: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  return readNumber(value, { label, min: 0, integer: true });
}

const MAX_IMAGE_LENGTH = 2_000_000;

/**
 * Images are stored as URLs or as data URLs uploaded through the admin panel.
 * Data URLs are accepted (with a size cap) so admin uploads persist in the DB
 * across refreshes and redeploys without external storage.
 * Never truncate image values: cutting a data URL/URL in half breaks rendering.
 */
function readImage(value: unknown, _options?: { allowDataUrl?: boolean }): string {
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (!text) return "";

  // Never persist internal API image references; they are display-only.
  if (text.startsWith("/api/product-image/")) return "";

  if (text.length > MAX_IMAGE_LENGTH) {
    throw new HttpError(
      400,
      text.startsWith("data:")
        ? "Image is too large. Please upload a smaller photo."
        : "Image URL is too long. Please use a shorter image URL.",
    );
  }

  return text;
}

function readFeatures(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new HttpError(400, "Features must be a list of strings.");
  return value
    .filter((feature): feature is string => typeof feature === "string")
    .map((feature) => feature.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 50);
}

function readAttributes(value: unknown, categorySlug: string | null): AdminProduct["attributes"] {
  const attrs = normalizeAttributes(value);
  // Keep only attributes that belong to the selected category to prevent stale cross-category data.
  switch (categorySlug) {
    case "watches":
      return {
        ...(attrs.strapMaterial ? { strapMaterial: attrs.strapMaterial } : {}),
        ...(attrs.movement ? { movement: attrs.movement } : {}),
      };
    case "rings":
      return {
        ...(attrs.material ? { material: attrs.material } : {}),
        ...(attrs.ringSize ? { ringSize: attrs.ringSize } : {}),
      };
    case "headphones":
      return {
        ...(attrs.headphoneType ? { headphoneType: attrs.headphoneType } : {}),
      };
    case "clothes":
      return {
        ...(attrs.sizes && attrs.sizes.length > 0 ? { sizes: attrs.sizes } : {}),
        ...(attrs.genderFit ? { genderFit: attrs.genderFit } : {}),
      };
    case "shoes":
      return {
        ...(attrs.shoeSize ? { shoeSize: attrs.shoeSize } : {}),
        ...(attrs.style ? { style: attrs.style } : {}),
      };
    default:
      return {};
  }
}

function readTimestamp(value: unknown): string {
  if (typeof value !== "string") return new Date().toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function generateSku(): string {
  return `AH-${createId().replace(/[^a-zA-Z0-9]/g, "").slice(0, 10).toUpperCase()}`;
}

function parseProductInput(
  value: unknown,
  options?: { requireKnownCategory?: boolean; allowDataImage?: boolean },
): AdminProduct {
  const item = asRecord(value, "Product");

  const name = readText(item.name, { label: "Product name", max: 160, required: true });
  const rawCategory = readText(item.category, {
    label: "Category",
    max: 100,
    fallback: "Uncategorized",
  });
  const categorySlug = normalizeCategorySlug(rawCategory);
  if (!categorySlug && options?.requireKnownCategory !== false) {
    throw new HttpError(
      400,
      "Category must be one of: Watches, Clothes, Rings, Shoes, Headphones, Attar & Perfume.",
    );
  }
  const category = categorySlug ? CATEGORY_NAME_BY_SLUG[categorySlug] : rawCategory;
  const price = readNumber(item.price, { label: "Price", min: 1, integer: true });

  return {
    id: readText(item.id, { label: "Product ID", max: 100 }) || createId(),
    sku: readText(item.sku, { label: "SKU", max: 80 }) || generateSku(),
    name,
    brand: readText(item.brand, {
      label: "Brand",
      max: 100,
      fallback: "AL HERMAIN",
    }),
    category,
    price,
    compareAtPrice: readNullableNumber(item.compareAtPrice, "Compare-at price"),
    stock: readNumber(item.stock ?? 0, { label: "Stock", min: 0, integer: true }),
    image: readImage(item.image, { allowDataUrl: options?.allowDataImage === true }),
    description: readText(item.description, { label: "Description", max: 10_000 }),
    featured: item.featured === true,
    rating: readNumber(item.rating ?? 4.8, { label: "Rating", min: 0, max: 5 }),
    reviews: readNumber(item.reviews ?? 0, { label: "Reviews", min: 0, integer: true }),
    features: readFeatures(item.features),
    attributes: readAttributes(item.attributes, categorySlug),
    createdAt: readTimestamp(item.createdAt),
    updatedAt: readTimestamp(item.updatedAt),
  };
}

function toIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function readRowFeatures(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((feature): feature is string => typeof feature === "string");
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed)
        ? parsed.filter((feature): feature is string => typeof feature === "string")
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function readRowAttributes(value: unknown): AdminProduct["attributes"] {
  if (typeof value === "string") {
    try {
      return normalizeAttributes(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return normalizeAttributes(value);
}

function mapRowToProduct(row: ProductRow): AdminProduct {
  const rawCategory = String(row.category);
  const category = normalizeCategoryName(rawCategory);
  return {
    id: String(row.id),
    sku: String(row.sku),
    name: String(row.name),
    brand: row.brand || "AL HERMAIN",
    category,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price === null ? null : Number(row.compare_at_price),
    stock: Number(row.stock),
    image: row.image ?? "",
    description: row.description ?? "",
    featured: row.featured === true,
    rating: Number(row.rating),
    reviews: Number(row.reviews),
    features: readRowFeatures(row.features),
    attributes: readAttributes(readRowAttributes(row.attributes), normalizeCategorySlug(rawCategory)),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function databaseErrorCode(error: unknown): string | undefined {
  const record = error as { code?: unknown; sourceError?: { code?: unknown } } | null;
  const code = record?.code ?? record?.sourceError?.code;
  return typeof code === "string" ? code : undefined;
}

function databaseErrorConstraint(error: unknown): string | undefined {
  const record = error as { constraint?: unknown; sourceError?: { constraint?: unknown } } | null;
  const constraint = record?.constraint ?? record?.sourceError?.constraint;
  return typeof constraint === "string" ? constraint : undefined;
}

function handleWriteError(error: unknown, message: string): never {
  const code = databaseErrorCode(error);
  if (code === "23505") {
    const constraint = databaseErrorConstraint(error)?.toLowerCase() ?? "";
    if (constraint.includes("sku")) {
      throw new HttpError(409, "A product with this SKU already exists. Please use a different SKU.");
    }
    if (constraint === "products_pkey" || constraint.includes("pkey") || constraint.includes("id")) {
      throw new HttpError(409, "A product with this ID already exists. Please try again.");
    }
    throw new HttpError(409, message);
  }
  throw error;
}

function productValues(product: AdminProduct) {
  return [
    product.id,
    product.sku,
    product.name,
    product.brand || "AL HERMAIN",
    product.category,
    product.price,
    product.compareAtPrice,
    product.stock,
    product.image || "",
    product.description || "",
    product.featured,
    product.rating,
    product.reviews,
    JSON.stringify(product.features),
    JSON.stringify(product.attributes ?? {}),
    new Date(product.createdAt),
    new Date(product.updatedAt),
  ] as const;
}

export async function listProducts(): Promise<AdminProduct[]> {
  const sql = await ensureDatabase();
  const rows = (await sql`
    SELECT * FROM products
    ORDER BY featured DESC, created_at DESC, id ASC
  `) as ProductRow[];
  return rows.map(mapRowToProduct);
}

type StorefrontProductRow = Pick<
  ProductRow,
  | "id"
  | "name"
  | "brand"
  | "category"
  | "price"
  | "compare_at_price"
  | "stock"
  | "image"
  | "description"
  | "featured"
  | "rating"
  | "reviews"
  | "features"
  | "attributes"
  | "updated_at"
>;

function mapRowToStorefrontProduct(row: StorefrontProductRow): AdminProduct {
  const rawCategory = String(row.category);
  const category = normalizeCategoryName(rawCategory);
  return {
    id: String(row.id),
    sku: "",
    name: String(row.name),
    brand: row.brand || "AL HERMAIN",
    category,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price === null ? null : Number(row.compare_at_price),
    stock: Number(row.stock),
    image: row.image ?? "",
    description: row.description ?? "",
    featured: row.featured === true,
    rating: Number(row.rating),
    reviews: Number(row.reviews),
    features: readRowFeatures(row.features),
    attributes: readAttributes(readRowAttributes(row.attributes), normalizeCategorySlug(rawCategory)),
    createdAt: "",
    updatedAt: toIso(row.updated_at),
  };
}

export async function listStorefrontProducts(options?: {
  category?: string;
  ids?: string[];
  limit?: number;
}): Promise<AdminProduct[]> {
  const sql = await ensureDatabase();
  const limit = Math.min(Math.max(Math.floor(options?.limit ?? 60), 1), 200);
  const categorySlug = options?.category ? normalizeCategorySlug(options.category) : null;
  const categoryName = categorySlug ? CATEGORY_NAME_BY_SLUG[categorySlug] : null;
  const ids = Array.from(
    new Set((options?.ids ?? []).map((id) => id.trim()).filter(Boolean)),
  ).slice(0, 200);

  let rows: StorefrontProductRow[];
  if (ids.length > 0) {
    rows = (await sql`
      SELECT id, name, brand, category, price, compare_at_price, stock, image, description, featured, rating, reviews, features, attributes, updated_at
      FROM products
      WHERE id = ANY(${ids}::text[])
      ORDER BY featured DESC, created_at DESC, id ASC
      LIMIT ${limit}
    `) as StorefrontProductRow[];
  } else if (categoryName) {
    rows = (await sql`
      SELECT id, name, brand, category, price, compare_at_price, stock, image, description, featured, rating, reviews, features, attributes, updated_at
      FROM products
      WHERE lower(category) = lower(${categoryName})
      ORDER BY featured DESC, created_at DESC, id ASC
      LIMIT ${limit}
    `) as StorefrontProductRow[];
  } else {
    rows = (await sql`
      SELECT id, name, brand, category, price, compare_at_price, stock, image, description, featured, rating, reviews, features, attributes, updated_at
      FROM products
      ORDER BY featured DESC, created_at DESC, id ASC
      LIMIT ${limit}
    `) as StorefrontProductRow[];
  }

  return rows.map(mapRowToStorefrontProduct);
}

function isUniqueViolation(error: unknown): boolean {
  return databaseErrorCode(error) === "23505";
}

async function insertProductRow(product: AdminProduct): Promise<AdminProduct> {
  const sql = await ensureDatabase();
  const values = productValues(product);
  const rows = (await sql`
    INSERT INTO products (
      id, sku, name, brand, category, price, compare_at_price,
      stock, image, description, featured, rating, reviews,
      features, attributes, created_at, updated_at
    ) VALUES (
      ${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]},
      ${values[5]}, ${values[6]}, ${values[7]}, ${values[8]}, ${values[9]},
      ${values[10]}, ${values[11]}, ${values[12]}, ${values[13]}::jsonb,
      ${values[14]}::jsonb, ${values[15]}, ${values[16]}
    )
    RETURNING *
  `) as ProductRow[];

  const row = rows[0];
  if (!row) {
    throw new HttpError(500, "Product was saved but could not be loaded. Please refresh.");
  }
  return mapRowToProduct(row);
}

function isLikelyAutoSku(sku: string): boolean {
  return /^AH-[A-Z0-9]+$/i.test(sku.trim());
}

export async function createProduct(input: unknown): Promise<AdminProduct> {
  const product = parseProductInput(input);
  const rawSku = readText((asRecord(input, "Product") as Record<string, unknown>).sku, {
    label: "SKU",
    max: 80,
  });
  const skuWasCustom = rawSku.length > 0 && !isLikelyAutoSku(rawSku);
  const now = new Date().toISOString();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate: AdminProduct = {
      ...product,
      // Always generate a fresh server-side ID for new products.
      id: createId(),
      // On retry, regenerate SKU when it wasn't a deliberate custom value.
      sku: attempt === 0 ? (product.sku || generateSku()) : skuWasCustom ? product.sku : generateSku(),
      createdAt: now,
      updatedAt: now,
    };

    try {
      return await insertProductRow(candidate);
    } catch (error) {
      if (isUniqueViolation(error)) {
        const constraint = databaseErrorConstraint(error)?.toLowerCase() ?? "";

        // Conflicting ID is always safe to retry with a new ID.
        if (constraint === "products_pkey" || constraint.includes("pkey")) {
          continue;
        }

        // Conflicting SKU: retry by regenerating unless the admin chose a custom SKU.
        if (constraint.includes("sku")) {
          if (!skuWasCustom) continue;
          handleWriteError(error, "A product with this SKU already exists. Please use a different SKU.");
        }

        // Unknown constraint: retry for auto-SKU creates, otherwise surface a clear message.
        if (!constraint && !skuWasCustom) {
          continue;
        }
      }

      handleWriteError(error, "A product with this ID or SKU already exists.");
    }
  }

  throw new HttpError(409, "Could not generate a unique product SKU. Please enter a custom SKU and try again.");
}

export async function updateProduct(id: string, patch: unknown): Promise<AdminProduct> {
  if (!id) throw new HttpError(400, "Product ID is required.");
  const sql = await ensureDatabase();
  const existingRows = (await sql`SELECT * FROM products WHERE id = ${id}`) as ProductRow[];
  const existing = existingRows[0];
  if (!existing) throw new HttpError(404, "Product not found.");

  const rawPatch = asRecord(patch, "Product update");
  const merged: Record<string, unknown> = { ...mapRowToProduct(existing) };
  const categoryTouched = Object.prototype.hasOwnProperty.call(rawPatch, "category");
  for (const field of PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(rawPatch, field)) {
      merged[field] = rawPatch[field];
    }
  }
  // IDs and timestamps are server-managed.
  merged.id = existing.id;
  merged.createdAt = toIso(existing.created_at);
  delete merged.updatedAt;

  // Preserve existing stored images when the admin saves without changing the image.
  // The client may send a public image route (/api/product-image/<id>) instead of the
  // original data URL to keep payloads small; treat that as unchanged.
  const nextImage = typeof merged.image === "string" ? merged.image.trim() : "";
  const existingImage = (existing.image ?? "").trim();
  const ownImageApiPath = `/api/product-image/${encodeURIComponent(existing.id)}`;
  if (nextImage && nextImage === ownImageApiPath && existingImage) {
    merged.image = existingImage;
  }
  const allowDataImage =
    typeof merged.image === "string" &&
    merged.image.trim().length > 0 &&
    merged.image.trim() === existingImage &&
    merged.image.trim().startsWith("data:");

  const product = parseProductInput(merged, { requireKnownCategory: categoryTouched, allowDataImage });
  const values = productValues({ ...product, updatedAt: new Date().toISOString() });

  try {
    const rows = (await sql`
      UPDATE products SET
        sku = ${values[1]},
        name = ${values[2]},
        brand = ${values[3]},
        category = ${values[4]},
        price = ${values[5]},
        compare_at_price = ${values[6]},
        stock = ${values[7]},
        image = ${values[8]},
        description = ${values[9]},
        featured = ${values[10]},
        rating = ${values[11]},
        reviews = ${values[12]},
        features = ${values[13]}::jsonb,
        attributes = ${values[14]}::jsonb,
        updated_at = NOW()
      WHERE id = ${values[0]}
      RETURNING *
    `) as ProductRow[];
    return mapRowToProduct(rows[0]);
  } catch (error) {
    handleWriteError(error, "A product with this SKU already exists.");
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (!id) throw new HttpError(400, "Product ID is required.");
  const sql = await ensureDatabase();
  const rows = (await sql`DELETE FROM products WHERE id = ${id} RETURNING id`) as { id: string }[];
  if (rows.length === 0) throw new HttpError(404, "Product not found.");
}

export async function importProducts(
  rawProducts: unknown,
  mode: "replace" | "upsert" = "replace",
): Promise<AdminProduct[]> {
  if (!Array.isArray(rawProducts) || rawProducts.length === 0) {
    throw new HttpError(400, "Import must contain at least one product.");
  }
  if (rawProducts.length > 500) {
    throw new HttpError(400, "Import is limited to 500 products.");
  }

  const products = rawProducts.map((item) => parseProductInput(item));
  const sql = await ensureDatabase();

  try {
    await sql.transaction((txn) => {
      const queries = [];
      if (mode === "replace") queries.push(txn`DELETE FROM products`);

      for (const product of products) {
        const values = productValues(product);
        if (mode === "upsert") {
          queries.push(txn`
            INSERT INTO products (
              id, sku, name, brand, category, price, compare_at_price,
              stock, image, description, featured, rating, reviews,
              features, attributes, created_at, updated_at
            ) VALUES (
              ${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]},
              ${values[5]}, ${values[6]}, ${values[7]}, ${values[8]}, ${values[9]},
              ${values[10]}, ${values[11]}, ${values[12]}, ${values[13]}::jsonb,
              ${values[14]}::jsonb, ${values[15]}, ${values[16]}
            )
            ON CONFLICT (id) DO UPDATE SET
              sku = EXCLUDED.sku,
              name = EXCLUDED.name,
              brand = EXCLUDED.brand,
              category = EXCLUDED.category,
              price = EXCLUDED.price,
              compare_at_price = EXCLUDED.compare_at_price,
              stock = EXCLUDED.stock,
              image = EXCLUDED.image,
              description = EXCLUDED.description,
              featured = EXCLUDED.featured,
              rating = EXCLUDED.rating,
              reviews = EXCLUDED.reviews,
              features = EXCLUDED.features,
              attributes = EXCLUDED.attributes,
              updated_at = NOW()
          `);
        } else {
          queries.push(txn`
            INSERT INTO products (
              id, sku, name, brand, category, price, compare_at_price,
              stock, image, description, featured, rating, reviews,
              features, attributes, created_at, updated_at
            ) VALUES (
              ${values[0]}, ${values[1]}, ${values[2]}, ${values[3]}, ${values[4]},
              ${values[5]}, ${values[6]}, ${values[7]}, ${values[8]}, ${values[9]},
              ${values[10]}, ${values[11]}, ${values[12]}, ${values[13]}::jsonb,
              ${values[14]}::jsonb, ${values[15]}, ${values[16]}
            )
            ON CONFLICT (id) DO NOTHING
          `);
        }
      }

      return queries;
    });
  } catch (error) {
    handleWriteError(error, "Imported products contain duplicate IDs or SKUs.");
  }

  return listProducts();
}

export async function resetDemoProducts(): Promise<AdminProduct[]> {
  // Safety: never wipe real catalog data. This project has no bundled demo
  // products, so "reset" only ensures defaults exist (none) and returns current
  // products without deleting or overwriting anything.
  await seedProducts(DEFAULT_PRODUCTS, { replace: false });
  return listProducts();
}

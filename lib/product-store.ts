import { ensureDatabase, seedProducts } from "./db";
import { HttpError } from "./http-error";
import { CATEGORY_NAME_BY_SLUG, normalizeCategorySlug, type CategorySlug } from "./catalog";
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
 * Images are stored as URLs or base64 data URLs. Never truncate them: cutting a
 * data URL in half produces a corrupt image that silently fails to render.
 */
function readImage(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (text.length > MAX_IMAGE_LENGTH) {
    throw new HttpError(400, "Image is too large. Please upload a smaller photo.");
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
  options?: { requireKnownCategory?: boolean },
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
      "Category must be one of: Watches, Clothes, Rings, Shoes, Headphones.",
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
    image: readImage(item.image),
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
  const category = String(row.category);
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
    attributes: readAttributes(readRowAttributes(row.attributes), normalizeCategorySlug(category)),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function databaseErrorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : undefined;
}

function handleWriteError(error: unknown, message: string): never {
  const code = databaseErrorCode(error);
  if (code === "23505") throw new HttpError(409, message);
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

export async function listProductsByCategory(slug: CategorySlug): Promise<AdminProduct[]> {
  const categoryName = CATEGORY_NAME_BY_SLUG[slug];
  const sql = await ensureDatabase();

  const rows =
    slug === "watches"
      ? ((await sql`
          SELECT * FROM products
          WHERE LOWER(category) IN ('watches', 'watch', 'gift sets', 'gift set', 'accessories', 'accessory')
          ORDER BY featured DESC, created_at DESC, id ASC
        `) as ProductRow[])
      : ((await sql`
          SELECT * FROM products
          WHERE LOWER(category) = LOWER(${categoryName})
          ORDER BY featured DESC, created_at DESC, id ASC
        `) as ProductRow[]);

  // Safety net: keep only products that normalize to the requested category.
  return rows
    .map(mapRowToProduct)
    .filter((product) => normalizeCategorySlug(product.category) === slug);
}

export async function createProduct(input: unknown): Promise<AdminProduct> {
  const product = parseProductInput(input);
  const sql = await ensureDatabase();
  const values = productValues(product);

  try {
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
    return mapRowToProduct(rows[0]);
  } catch (error) {
    handleWriteError(error, "A product with this ID or SKU already exists.");
  }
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

  const product = parseProductInput(merged, { requireKnownCategory: categoryTouched });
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
  await seedProducts(DEFAULT_PRODUCTS, { replace: true });
  return listProducts();
}

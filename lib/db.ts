import { neon } from "@neondatabase/serverless";
import { DEFAULT_PRODUCTS, type AdminProduct } from "./product-repository";
import { DEFAULT_BANNER_SLOTS } from "./banner-slots";
import { HttpError } from "./http-error";

type SqlClient = ReturnType<typeof neon>;

let sqlClient: SqlClient | null = null;
let initialization: Promise<void> | null = null;

const SEED_MARKER = "products_seeded";

const CORE_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    brand TEXT,
    category TEXT NOT NULL,
    price INTEGER NOT NULL,
    compare_at_price INTEGER,
    stock INTEGER NOT NULL DEFAULT 0,
    image TEXT,
    description TEXT,
    featured BOOLEAN NOT NULL DEFAULT false,
    rating NUMERIC(3,2) DEFAULT 5.0,
    reviews INTEGER NOT NULL DEFAULT 0,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  // Safe migrations for older databases that predate newer product columns.
  // These keep existing rows/images intact and only add missing columns.
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS brand TEXT`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price INTEGER`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS image TEXT`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2) DEFAULT 5.0`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS reviews INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS attributes JSONB NOT NULL DEFAULT '{}'::jsonb`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW()`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`,
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT,
    customer_phone TEXT,
    delivery_address TEXT,
    notes TEXT,
    items JSONB NOT NULL,
    subtotal INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS banner_slots (
    id TEXT PRIMARY KEY,
    slot INTEGER NOT NULL UNIQUE,
    enabled BOOLEAN NOT NULL DEFAULT true,
    tag TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    cta_label TEXT NOT NULL DEFAULT '',
    href TEXT NOT NULL DEFAULT '/',
    image TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '',
    gradient_a TEXT NOT NULL DEFAULT '#1a1a1a',
    gradient_b TEXT NOT NULL DEFAULT '#000000',
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS bms_schema_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS products_featured_created_idx
    ON products (featured DESC, created_at DESC, id ASC)`,
  `CREATE INDEX IF NOT EXISTS orders_created_at_idx
    ON orders (created_at DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS banner_slots_slot_idx
    ON banner_slots (slot ASC)`,
];

const ORDER_FUNCTION_STATEMENTS = [
  `CREATE OR REPLACE FUNCTION bms_place_order(
    p_items JSONB,
    p_customer JSONB,
    p_order_id TEXT
  ) RETURNS orders
  LANGUAGE plpgsql
  AS $bms_order_fn$
  DECLARE
    v_item JSONB;
    v_product products%ROWTYPE;
    v_quantity INTEGER;
    v_order_items JSONB := '[]'::jsonb;
    v_subtotal INTEGER := 0;
    v_order orders%ROWTYPE;
  BEGIN
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
       OR jsonb_array_length(p_items) < 1
       OR jsonb_array_length(p_items) > 20 THEN
      RAISE EXCEPTION 'Cart must contain 1 to 20 items' USING ERRCODE = '22023';
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) AS value LOOP
      v_quantity := (v_item->>'quantity')::INTEGER;

      IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 20 THEN
        RAISE EXCEPTION 'Invalid item quantity' USING ERRCODE = '22023';
      END IF;

      SELECT * INTO v_product
        FROM products
       WHERE id = v_item->>'productId'
       FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'One or more products are no longer available' USING ERRCODE = '23503';
      END IF;

      IF v_product.stock < v_quantity THEN
        RAISE EXCEPTION 'Insufficient stock for %', v_product.name USING ERRCODE = '23514';
      END IF;

      v_subtotal := v_subtotal + (v_product.price * v_quantity);

      v_order_items := v_order_items || jsonb_build_array(
        jsonb_build_object(
          'productId', v_product.id,
          'name', v_product.name,
          'quantity', v_quantity,
          'price', v_product.price,
          'lineTotal', v_product.price * v_quantity
        )
      );

      UPDATE products
         SET stock = stock - v_quantity,
             updated_at = NOW()
       WHERE id = v_product.id;
    END LOOP;

    INSERT INTO orders (
      id, customer_name, customer_phone, delivery_address,
      notes, items, subtotal, status
    ) VALUES (
      p_order_id,
      COALESCE(p_customer->>'name', ''),
      COALESCE(p_customer->>'phone', ''),
      COALESCE(p_customer->>'address', ''),
      COALESCE(p_customer->>'notes', ''),
      v_order_items,
      v_subtotal,
      'confirmed'
    )
    RETURNING * INTO v_order;

    RETURN v_order;
  END;
  $bms_order_fn$;`,
];

function readConnectionString(): string {
  const connectionString =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim();

  if (!connectionString) {
    throw new HttpError(
      500,
      "Database connection is not configured. Set DATABASE_URL in Vercel (Project Settings > Environment Variables) and redeploy.",
    );
  }
  return connectionString;
}

/** Returns the shared Neon client. Only server-side route handlers may import this. */
export function getSql(): SqlClient {
  if (!sqlClient) sqlClient = neon(readConnectionString());
  return sqlClient;
}

function toTimestamp(value: string | undefined): Date {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

/** Inserts products, optionally replacing the current catalog first. */
export async function seedProducts(
  products: AdminProduct[],
  { replace = false }: { replace?: boolean } = {},
): Promise<void> {
  if (products.length === 0 && !replace) return;

  const sql = getSql();

  await sql.transaction((txn) => {
    const queries = [];
    if (replace) queries.push(txn`DELETE FROM products`);

    for (const product of products) {
      queries.push(txn`
        INSERT INTO products (
          id, sku, name, brand, category, price, compare_at_price,
          stock, image, description, featured, rating, reviews,
          features, attributes, created_at, updated_at
        ) VALUES (
          ${product.id},
          ${product.sku},
          ${product.name},
          ${product.brand || "AL HERMAIN"},
          ${product.category},
          ${product.price},
          ${product.compareAtPrice},
          ${product.stock},
          ${product.image || ""},
          ${product.description || ""},
          ${product.featured},
          ${product.rating},
          ${product.reviews},
          ${JSON.stringify(product.features)}::jsonb,
          ${JSON.stringify(product.attributes ?? {})}::jsonb,
          ${toTimestamp(product.createdAt)},
          ${toTimestamp(product.updatedAt)}
        )
        ON CONFLICT (id) DO NOTHING
      `);
    }

    return queries;
  });
}

async function initialize(sql: SqlClient): Promise<void> {
  // Neon's HTTP driver commits DDL only when queries run through a batch
  // transaction; `unsafe()` single queries are not persisted. Keep schema
  // creation atomic so every server instance sees the same tables.
  await sql.transaction(CORE_SCHEMA_STATEMENTS.map((statement) => sql.query(statement)));

  // Keep product/catalog setup independent from the order function so a
  // function-specific issue cannot block admin product CRUD or storefront reads.
  try {
    await sql.transaction(ORDER_FUNCTION_STATEMENTS.map((statement) => sql.query(statement)));
  } catch (error) {
    console.error("Order function setup failed (product/catalog still available):", error);
  }

  const marker = (await sql`SELECT value FROM bms_schema_state WHERE key = ${SEED_MARKER}`) as {
    value: string;
  }[];
  if (marker.length === 0) {
    const count = (await sql`SELECT COUNT(*)::int AS count FROM products`) as {
      count: number;
    }[];
    if (Number(count[0]?.count ?? 0) === 0) {
      await seedProducts(DEFAULT_PRODUCTS);
    }

    await sql`
      INSERT INTO bms_schema_state (key, value)
      VALUES (${SEED_MARKER}, NOW()::text)
      ON CONFLICT (key) DO NOTHING
    `;
  }

  // Seed homepage banner slots once (idempotent). Existing rows are never overwritten.
  const bannerCount = (await sql`SELECT COUNT(*)::int AS count FROM banner_slots`) as {
    count: number;
  }[];
  if (Number(bannerCount[0]?.count ?? 0) === 0) {
    for (const slot of DEFAULT_BANNER_SLOTS) {
      await sql`
        INSERT INTO banner_slots (
          id, slot, enabled, tag, title, description, cta_label, href,
          image, icon, gradient_a, gradient_b, updated_at
        ) VALUES (
          ${slot.id}, ${slot.slot}, ${slot.enabled}, ${slot.tag}, ${slot.title},
          ${slot.description}, ${slot.ctaLabel}, ${slot.href}, ${slot.image},
          ${slot.icon}, ${slot.gradientA}, ${slot.gradientB}, ${slot.updatedAt}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }
}

/**
 * Ensures the schema exists and the demo catalog is seeded exactly once.
 * The promise is cached per server instance so first-request setup is idempotent.
 */
export async function ensureDatabase(): Promise<SqlClient> {
  const sql = getSql();
  if (!initialization) {
    initialization = initialize(sql).catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
  return sql;
}

import { ensureDatabase } from "./db";
import { HttpError } from "./http-error";
import {
  normalizeOrderItems,
  type AdminOrder,
  type OrderConfirmation,
  type OrderCustomer,
  type OrderItem,
} from "./orders";

type OrderRow = {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  delivery_address: string | null;
  notes: string | null;
  items: unknown;
  subtotal: number | string;
  status: string | null;
  created_at: string | Date;
};

function createOrderId(): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
  return `BMS-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

function toIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function mapRowToOrder(row: OrderRow): AdminOrder {
  const items = normalizeOrderItems(row.items);

  return {
    orderId: String(row.id),
    createdAt: toIso(row.created_at),
    items,
    subtotal: Number(row.subtotal),
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    customer: {
      name: row.customer_name ?? "",
      phone: row.customer_phone ?? "",
      address: row.delivery_address ?? "",
      notes: row.notes || undefined,
    },
    status: row.status || "confirmed",
  };
}

function throwForDatabaseError(error: unknown): never {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "23514" || code === "check_violation") {
    throw new HttpError(
      409,
      "One or more items are out of stock or exceed the available quantity.",
    );
  }
  if (code === "23503" || code === "foreign_key_violation") {
    throw new HttpError(409, "One or more products are no longer available. Please refresh.");
  }
  if (code === "22023" || code === "invalid_parameter_value") {
    throw new HttpError(400, "One or more items are invalid.");
  }
  if (code === "23505" || code === "unique_violation") {
    throw new HttpError(409, "Could not create a unique order reference. Please try again.");
  }
  throw error;
}

/** Creates an order and decrements stock in one atomic Postgres transaction. */
export async function createDbOrder({
  customer,
  items,
}: {
  customer: OrderCustomer;
  items: OrderItem[];
}): Promise<OrderConfirmation> {
  if (items.length === 0 || items.length > 20) {
    throw new HttpError(400, "Cart must contain 1 to 20 items.");
  }

  const sql = await ensureDatabase();
  const payload = items.map(({ productId, quantity }) => ({ productId, quantity }));

  try {
    const rows = (await sql`
      SELECT * FROM bms_place_order(
        ${JSON.stringify(payload)}::jsonb,
        ${JSON.stringify(customer)}::jsonb,
        ${createOrderId()}
      )
    `) as OrderRow[];

    return mapRowToOrder(rows[0]);
  } catch (error) {
    throwForDatabaseError(error);
  }
}

/** Returns recent orders for the protected admin panel. */
export async function listOrders(limit = 50): Promise<AdminOrder[]> {
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const sql = await ensureDatabase();
  const rows = (await sql`
    SELECT * FROM orders
    ORDER BY created_at DESC, id DESC
    LIMIT ${safeLimit}
  `) as OrderRow[];
  return rows.map(mapRowToOrder);
}

import { formatPrice } from "./products";

export const ORDER_STORAGE_KEY = "bilal-mega-store-orders";
export const MAX_RECENT_ORDERS = 10;

export type OrderCustomer = {
  name: string;
  phone: string;
  address: string;
  notes?: string;
};

export type OrderItem = {
  productId?: string;
  name: string;
  quantity: number;
  price: number;
  lineTotal: number;
};

export type OrderConfirmation = {
  orderId: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  itemCount: number;
  customer: OrderCustomer;
};

/** Order shape returned by the protected admin orders endpoint. */
export type AdminOrder = OrderConfirmation & { status: string };

function cleanString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function finiteNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Builds the opt-in WhatsApp message for an already-placed order. */
export function orderConfirmationMessage(order: OrderConfirmation): string {
  const lines = order.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.name} x${item.quantity} — ${formatPrice(item.lineTotal)}`,
    )
    .join("\n");

  const customerLines = [
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    order.customer.address ? `Delivery: ${order.customer.address}` : "",
    order.customer.notes ? `Notes: ${order.customer.notes}` : "",
  ].filter(Boolean);

  return (
    `Assalamualaikum! I placed this order on Bilal Mega Store ` +
    `(Order ID: ${order.orderId}):\n\n` +
    `${customerLines.join("\n")}\n\n` +
    `${lines}\n\n` +
    `Subtotal: ${formatPrice(order.subtotal)}\n\n` +
    `Please confirm availability and delivery details.`
  );
}

/** Normalizes order items from JSONB or localStorage without trusting their shape. */
export function normalizeOrderItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry): OrderItem[] => {
    if (typeof entry !== "object" || entry === null) return [];
    const item = entry as Record<string, unknown>;
    const name = cleanString(item.name, 160);
    const quantity = finiteNumber(item.quantity);
    const price = finiteNumber(item.price);
    const lineTotal = finiteNumber(item.lineTotal);
    if (!name || quantity === null || price === null || lineTotal === null) return [];

    return [
      {
        productId: cleanString(item.productId, 100) || undefined,
        name,
        quantity: Math.max(1, Math.floor(quantity)),
        price: Math.max(0, price),
        lineTotal: Math.max(0, lineTotal),
      },
    ];
  });
}

/** Normalizes stored orders so old or edited localStorage data cannot break the UI. */
export function normalizeOrder(value: unknown): OrderConfirmation | null {
  if (typeof value !== "object" || value === null) return null;

  const raw = value as Record<string, unknown>;
  const orderId = cleanString(raw.orderId, 80);
  const createdAt = cleanString(raw.createdAt, 40);
  const rawCustomer =
    typeof raw.customer === "object" && raw.customer !== null
      ? (raw.customer as Record<string, unknown>)
      : {};
  const customer: OrderCustomer = {
    name: cleanString(rawCustomer.name, 100),
    phone: cleanString(rawCustomer.phone, 40),
    address: cleanString(rawCustomer.address, 500),
    notes: cleanString(rawCustomer.notes, 500) || undefined,
  };

  if (!orderId || !createdAt || !customer.name || !customer.phone) return null;

  const items = normalizeOrderItems(raw.items);
  if (items.length === 0) return null;

  return {
    orderId,
    createdAt,
    items,
    subtotal: Math.max(0, finiteNumber(raw.subtotal) ?? 0),
    itemCount: Math.max(1, Math.floor(finiteNumber(raw.itemCount) ?? 0) || 1),
    customer,
  };
}

export function loadRecentOrders(): OrderConfirmation[] {
  try {
    const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeOrder)
      .filter((order): order is OrderConfirmation => order !== null)
      .slice(0, MAX_RECENT_ORDERS);
  } catch {
    return [];
  }
}

export function saveRecentOrders(orders: OrderConfirmation[]): void {
  window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
}

/** Normalizes an order returned by GET /api/admin/orders. */
export function normalizeAdminOrder(value: unknown): AdminOrder | null {
  const order = normalizeOrder(value);
  if (!order) return null;

  const raw = value as Record<string, unknown>;
  return {
    ...order,
    status: cleanString(raw.status, 40) || "confirmed",
  };
}

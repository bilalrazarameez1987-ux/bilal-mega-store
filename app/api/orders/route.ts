import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { sendOrderNotification } from "@/lib/ntfy";
import { createDbOrder } from "@/lib/order-store";
import { type OrderCustomer, type OrderItem } from "@/lib/orders";

type IncomingItem = {
  productId?: unknown;
  name?: unknown;
  quantity?: unknown;
  price?: unknown;
};

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function readCustomer(payload: Record<string, unknown>): OrderCustomer | null {
  const raw = payload.customer;
  const source =
    typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : payload;

  const name = cleanText(source.name ?? payload.customerName, 100);
  const phone = cleanText(source.phone ?? payload.customerPhone, 40);
  const legacyNotes = cleanText(payload.deliveryNotes, 500);
  const address =
    cleanText(source.address ?? payload.customerAddress ?? payload.deliveryAddress, 500) ||
    legacyNotes;
  const notes = cleanText(source.notes ?? payload.notes, 500);

  if (!name || phone.replace(/\D/g, "").length < 7) return null;
  return { name, phone, address, notes };
}

function errorResponse(error: unknown): NextResponse {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("Failed to create order:", error);
  return NextResponse.json(
    { error: "We could not place your order. Please try again." },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const customer = readCustomer(payload);
  if (!customer) {
    return NextResponse.json(
      { error: "Please provide a valid name and phone number." },
      { status: 400 },
    );
  }

  const rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 20) {
    return NextResponse.json({ error: "Cart must contain 1 to 20 items." }, { status: 400 });
  }

  try {
    const items = rawItems.map((raw): OrderItem => {
      const item = (typeof raw === "object" && raw !== null ? raw : {}) as IncomingItem;
      const productId = cleanText(item.productId, 100);
      const quantity = Number(item.quantity);
      const price = Number(item.price);

      if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        throw new HttpError(400, "One or more items are invalid.");
      }

      return {
        productId,
        name: cleanText(item.name, 160) || "Product",
        quantity,
        price: Number.isFinite(price) ? Math.max(0, price) : 0,
        lineTotal: Number.isFinite(price) ? Math.max(0, price) * quantity : 0,
      };
    });

    const order = await createDbOrder({ customer, items });

    // The order is already committed. A notification failure must not roll it back
    // or make the storefront think the order failed.
    try {
      await sendOrderNotification({
        customerName: customer.name,
        customerPhone: customer.phone,
        address: customer.address,
        notes: customer.notes,
        items: order.items.map(({ name, quantity, lineTotal }) => ({ name, quantity, lineTotal })),
        subtotal: order.subtotal,
      });
    } catch (notificationError) {
      console.error("Failed to send order notification:", readErrorMessage(notificationError, ""));
    }

    return NextResponse.json({ ok: true, ...order });
  } catch (error) {
    return errorResponse(error);
  }
}

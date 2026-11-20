import { NextResponse } from "next/server";
import { sendOrderNotification } from "@/lib/ntfy";

type IncomingItem = {
  name?: unknown;
  quantity?: unknown;
  price?: unknown;
};

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 20) {
    return NextResponse.json({ error: "Cart must contain 1 to 20 items." }, { status: 400 });
  }

  const items = rawItems.flatMap((raw: IncomingItem) => {
    if (typeof raw !== "object" || raw === null) return [];
    const name = cleanText(raw.name, 160);
    const quantity = Number(raw.quantity);
    const price = Number(raw.price);
    if (
      !name ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return [];
    }
    return [{ name, quantity, price, lineTotal: price * quantity }];
  });

  if (items.length !== rawItems.length) {
    return NextResponse.json({ error: "One or more items are invalid." }, { status: 400 });
  }

  try {
    await sendOrderNotification({
      customerName: cleanText(payload.customerName, 100),
      customerPhone: cleanText(payload.customerPhone, 40),
      items: items.map(({ name, quantity, lineTotal }) => ({ name, quantity, lineTotal })),
      subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to send order notification:", error);
    return NextResponse.json(
      { error: "Could not send the notification." },
      { status: 502 },
    );
  }
}

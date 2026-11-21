/**
 * Server-only ntfy publisher.
 * All sensitive configuration (server, topic, token) lives in environment variables.
 */

export type OrderNotification = {
  customerName: string;
  customerPhone: string;
  address?: string;
  notes?: string;
  items: { name: string; quantity: number; lineTotal: number }[];
  subtotal: number;
};

export async function sendOrderNotification(order: OrderNotification): Promise<void> {
  const server = (process.env.NTFY_SERVER ?? "https://ntfy.sh").replace(/\/+$/, "");
  const topic = process.env.NTFY_TOPIC;
  if (!topic) throw new Error("NTFY_TOPIC is not configured");

  const lines = order.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.name} x${item.quantity} — Rs. ${item.lineTotal.toLocaleString("en-PK")}`,
    )
    .join("\n");

  const message = [
    "New order received on Bilal Mega Store",
    "",
    order.customerName ? `Customer: ${order.customerName}` : "",
    order.customerPhone ? `Phone: ${order.customerPhone}` : "",
    order.address ? `Delivery: ${order.address}` : "",
    order.notes ? `Notes: ${order.notes}` : "",
    "",
    "Items:",
    lines,
    "",
    `Subtotal: Rs. ${order.subtotal.toLocaleString("en-PK")}`,
    "",
    "Order placed on the website. Please confirm availability and delivery.",
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    Title: "New order - Bilal Mega Store",
    Tags: "shopping_bags,white_check_mark",
    // High priority makes Android/iOS show a heads-up banner even when the
    // ntfy app is in the background instead of only adding it to the inbox.
    Priority: "high",
  };

  const token = process.env.NTFY_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${server}/${encodeURIComponent(topic)}`, {
    method: "POST",
    headers,
    body: message,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`ntfy responded with ${response.status}`);
  }
}

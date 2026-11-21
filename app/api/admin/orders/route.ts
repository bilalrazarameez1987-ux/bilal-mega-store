import { NextResponse } from "next/server";
import { readErrorMessage } from "@/lib/http-error";
import { listOrders } from "@/lib/order-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestedLimit = Number(new URL(request.url).searchParams.get("limit") ?? 50);
  const limit = Number.isFinite(requestedLimit) ? requestedLimit : 50;

  try {
    const orders = await listOrders(limit);
    return NextResponse.json(orders, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load orders:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not load orders." }, { status: 500 });
  }
}

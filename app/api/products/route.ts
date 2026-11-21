import { NextResponse } from "next/server";
import { readErrorMessage } from "@/lib/http-error";
import { listProducts } from "@/lib/product-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listProducts();
    return NextResponse.json(products, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load products:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not load products." }, { status: 500 });
  }
}

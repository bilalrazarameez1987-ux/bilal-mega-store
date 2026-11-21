import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { importProducts } from "@/lib/product-store";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const payload =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  const products = Array.isArray(body) ? body : payload.products;
  const requestedMode = payload.mode;
  const mode = requestedMode === "upsert" ? "upsert" : "replace";

  try {
    const imported = await importProducts(products, mode);
    return NextResponse.json({ products: imported, mode });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to import products:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not import products." }, { status: 500 });
  }
}

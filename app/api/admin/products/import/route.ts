import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readDatabaseQuotaMessage, readErrorMessage } from "@/lib/http-error";
import { toPublicImageSrc } from "@/lib/products";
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
    revalidateTag("products", "max");
    return NextResponse.json({
      products: imported.map((product) => ({
        ...product,
        image: toPublicImageSrc(product.id, product.image, product.updatedAt),
      })),
      mode,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const quotaMessage = readDatabaseQuotaMessage(error);
    if (quotaMessage) {
      return NextResponse.json({ error: quotaMessage }, { status: 503 });
    }
    console.error("Failed to import products:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not import products." }, { status: 500 });
  }
}

import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readDatabaseQuotaMessage, readErrorMessage } from "@/lib/http-error";
import { toPublicImageSrc } from "@/lib/products";
import { createProduct } from "@/lib/product-store";

function databaseErrorMessage(error: unknown): string | null {
  const record = error as {
    code?: unknown;
    constraint?: unknown;
    column?: unknown;
    detail?: unknown;
    sourceError?: { code?: unknown; constraint?: unknown; column?: unknown };
  } | null;
  const code =
    typeof record?.code === "string"
      ? record.code
      : typeof record?.sourceError?.code === "string"
        ? record.sourceError.code
        : "";
  const constraint =
    typeof record?.constraint === "string"
      ? record.constraint.toLowerCase()
      : typeof record?.sourceError?.constraint === "string"
        ? record.sourceError.constraint.toLowerCase()
        : "";
  const column =
    typeof record?.column === "string"
      ? record.column.toLowerCase()
      : typeof record?.sourceError?.column === "string"
        ? record.sourceError.column.toLowerCase()
        : "";

  if (code === "23505") {
    if (constraint.includes("sku")) return "A product with this SKU already exists. Please use a different SKU.";
    if (constraint === "products_pkey" || constraint.includes("pkey")) {
      return "A product with this ID already exists. Please try again.";
    }
    return "This product conflicts with an existing product (duplicate ID or SKU). Please try again.";
  }

  if (code === "23502") {
    if (column) return `Missing required product field: ${column}.`;
    return "A required product field is missing.";
  }

  if (code === "22001") {
    return "One of the product fields is too long. Please shorten it and try again.";
  }

  if (code === "42703") {
    return "The product database schema is out of date. Please refresh and try again.";
  }

  return null;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request. Please try again." }, { status: 400 });
  }

  try {
    const product = await createProduct(
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).product ?? body
        : body,
    );
    revalidateTag("products", "max");
    return NextResponse.json(
      { product: { ...product, image: toPublicImageSrc(product.id, product.image, product.updatedAt) } },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const quotaMessage = readDatabaseQuotaMessage(error);
    if (quotaMessage) {
      return NextResponse.json({ error: quotaMessage }, { status: 503 });
    }

    const dbMessage = databaseErrorMessage(error);
    if (dbMessage) {
      const record = error as { code?: unknown; sourceError?: { code?: unknown } } | null;
      const code =
        typeof record?.code === "string"
          ? record.code
          : typeof record?.sourceError?.code === "string"
            ? record.sourceError.code
            : "";
      const status = code === "23505" ? 409 : 400;
      return NextResponse.json({ error: dbMessage }, { status });
    }

    const detail = readErrorMessage(error, "");
    console.error("Failed to create product:", detail || error);
    return NextResponse.json(
      { error: "Could not create product. Please try again." },
      { status: 500 },
    );
  }
}

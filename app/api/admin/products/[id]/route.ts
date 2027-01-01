import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readDatabaseQuotaMessage, readErrorMessage } from "@/lib/http-error";
import { toPublicImageSrc } from "@/lib/products";
import { deleteProduct, updateProduct } from "@/lib/product-store";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const patch =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).product ?? body
        : body;
    const product = await updateProduct(id, patch);
    revalidateTag("products", "max");
    return NextResponse.json({
      product: { ...product, image: toPublicImageSrc(product.id, product.image, product.updatedAt) },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const quotaMessage = readDatabaseQuotaMessage(error);
    if (quotaMessage) {
      return NextResponse.json({ error: quotaMessage }, { status: 503 });
    }
    console.error("Failed to update product:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not update product." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  try {
    await deleteProduct(id);
    revalidateTag("products", "max");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const quotaMessage = readDatabaseQuotaMessage(error);
    if (quotaMessage) {
      return NextResponse.json({ error: quotaMessage }, { status: 503 });
    }
    console.error("Failed to delete product:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not delete product." }, { status: 500 });
  }
}

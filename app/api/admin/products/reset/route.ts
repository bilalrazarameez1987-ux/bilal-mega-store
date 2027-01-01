import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readDatabaseQuotaMessage, readErrorMessage } from "@/lib/http-error";
import { toPublicImageSrc } from "@/lib/products";
import { resetDemoProducts } from "@/lib/product-store";

export async function POST() {
  try {
    const products = await resetDemoProducts();
    revalidateTag("products", "max");
    return NextResponse.json({
      products: products.map((product) => ({
        ...product,
        image: toPublicImageSrc(product.id, product.image, product.updatedAt),
      })),
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const quotaMessage = readDatabaseQuotaMessage(error);
    if (quotaMessage) {
      return NextResponse.json({ error: quotaMessage }, { status: 503 });
    }
    console.error("Failed to reset products:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not reset products." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { listProducts } from "@/lib/product-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listProducts();
    return NextResponse.json(products, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const detail = readErrorMessage(error, "Unknown error");
    console.error("Failed to load products:", detail, error);

    // HttpError messages are intentional/safe (e.g. missing DATABASE_URL).
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message, code: "PRODUCTS_LOAD_FAILED" },
        { status: error.status },
      );
    }

    const isProd = process.env.NODE_ENV === "production";
    return NextResponse.json(
      {
        error: isProd ? "Could not load products." : `Could not load products. ${detail}`,
        code: "PRODUCTS_LOAD_FAILED",
      },
      { status: 500 },
    );
  }
}

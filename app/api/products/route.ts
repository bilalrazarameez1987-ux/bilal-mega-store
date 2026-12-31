import { NextRequest, NextResponse } from "next/server";
import { HttpError, readDatabaseQuotaMessage, readErrorMessage } from "@/lib/http-error";
import { listStorefrontProducts } from "@/lib/product-store";

export const revalidate = 60;

function safeLoadErrorMessage(error: unknown): string {
  const detail = readErrorMessage(error, "");
  const code = (error as { code?: unknown } | null)?.code;

  if (code === "42703") {
    return "Product database schema is out of date. Please refresh and try again.";
  }
  if (code === "42P01") {
    return "Product database table is missing. Please check the database setup.";
  }
  if (code === "28P01" || code === "28000") {
    return "Database authentication failed. Please check DATABASE_URL on Vercel.";
  }
  if (code === "3D000") {
    return "Database not found. Please check DATABASE_URL on Vercel.";
  }
  if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ETIMEDOUT") {
    return "Could not connect to the database. Please check DATABASE_URL on Vercel.";
  }

  const quotaMessage = readDatabaseQuotaMessage(error);
  if (quotaMessage) {
    return `${quotaMessage} (Products could not be loaded.)`;
  }

  const lower = detail.toLowerCase();
  if (lower.includes("database_url") || lower.includes("connection string")) {
    return "Database connection is not configured. Please set DATABASE_URL in Vercel environment variables.";
  }
  if (lower.includes("password authentication") || lower.includes("authentication failed")) {
    return "Database authentication failed. Please check DATABASE_URL on Vercel.";
  }
  if (lower.includes("fetch failed") || lower.includes("network") || lower.includes("getaddrinfo")) {
    return "Could not connect to the database. Please check DATABASE_URL and database availability.";
  }

  return detail
    ? `Could not load products. ${detail}`
    : "Could not load products. Please check the database connection.";
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim() || undefined;
    const idsParam = searchParams.get("ids");
    const ids = idsParam
      ? idsParam
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean)
          .slice(0, 200)
      : undefined;
    const limitParam = Number(searchParams.get("limit"));
    const limit = Number.isFinite(limitParam) ? limitParam : ids && ids.length > 0 ? 200 : 100;

    const products = await listStorefrontProducts({ category, ids, limit });
    return NextResponse.json(products, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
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

    return NextResponse.json(
      { error: safeLoadErrorMessage(error), code: "PRODUCTS_LOAD_FAILED" },
      { status: 500 },
    );
  }
}

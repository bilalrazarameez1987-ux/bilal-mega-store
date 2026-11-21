import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { createProduct } from "@/lib/product-store";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const product = await createProduct(
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).product ?? body
        : body,
    );
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to create product:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not create product." }, { status: 500 });
  }
}

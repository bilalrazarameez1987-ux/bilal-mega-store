import { NextResponse } from "next/server";
import { readErrorMessage } from "@/lib/http-error";
import { resetDemoProducts } from "@/lib/product-store";

export async function POST() {
  try {
    const products = await resetDemoProducts();
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Failed to reset products:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not reset products." }, { status: 500 });
  }
}

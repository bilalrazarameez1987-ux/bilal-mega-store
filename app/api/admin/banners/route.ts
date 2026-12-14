import { NextResponse } from "next/server";
import { readErrorMessage } from "@/lib/http-error";
import { listBannerSlots } from "@/lib/banner-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const slots = await listBannerSlots();
    return NextResponse.json({ slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load banner slots:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not load banner slots." }, { status: 500 });
  }
}

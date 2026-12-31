import { NextResponse } from "next/server";
import { readErrorMessage } from "@/lib/http-error";
import { listEnabledBannerSlots } from "@/lib/banner-store";

export const revalidate = 60;

export async function GET() {
  try {
    const slots = await listEnabledBannerSlots();
    return NextResponse.json(slots, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Failed to load banner slots:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not load banner slots." }, { status: 500 });
  }
}

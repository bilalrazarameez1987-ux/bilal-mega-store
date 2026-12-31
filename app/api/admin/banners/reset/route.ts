import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { resetBannerSlots } from "@/lib/banner-store";

export async function POST() {
  try {
    const slots = await resetBannerSlots();
    revalidateTag("banners", "max");
    return NextResponse.json({ slots });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to reset banner slots:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not reset banner slots." }, { status: 500 });
  }
}

import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError, readErrorMessage } from "@/lib/http-error";
import { updateBannerSlot } from "@/lib/banner-store";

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
        ? ((body as Record<string, unknown>).slot ?? body)
        : body;
    const slot = await updateBannerSlot(id, patch);
    revalidateTag("banners", "max");
    return NextResponse.json({ slot });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Failed to update banner slot:", readErrorMessage(error, ""));
    return NextResponse.json({ error: "Could not update banner slot." }, { status: 500 });
  }
}

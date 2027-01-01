import { NextResponse } from "next/server";
import { ensureDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function parseDataUrl(dataUrl: string): { contentType: string; body: Buffer } | null {
  const match = dataUrl.match(/^data:([^;,]+)?((?:;[^,]*)*?)(;base64)?,(.*)$/i);
  if (!match) return null;
  const contentType = (match[1] || "application/octet-stream").trim().toLowerCase();
  const isBase64 = Boolean(match[3]);
  const data = match[4] ?? "";
  try {
    const body = isBase64
      ? Buffer.from(data, "base64")
      : Buffer.from(decodeURIComponent(data), "utf8");
    if (body.length === 0) return null;
    return { contentType, body };
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!id) return new NextResponse("Missing id", { status: 400 });

  try {
    const sql = await ensureDatabase();
    const rows = (await sql`SELECT image FROM products WHERE id = ${id} LIMIT 1`) as {
      image: string | null;
    }[];
    const image = rows[0]?.image?.trim() ?? "";
    if (!image) return new NextResponse("Not found", { status: 404 });

    if (image.startsWith("data:")) {
      const parsed = parseDataUrl(image);
      if (!parsed) return new NextResponse("Invalid image", { status: 400 });
      const hasVersion = new URL(request.url).searchParams.has("v");
      return new NextResponse(new Uint8Array(parsed.body), {
        status: 200,
        headers: {
          "Content-Type": parsed.contentType,
          "Cache-Control": hasVersion
            ? "public, max-age=31536000, immutable"
            : "public, max-age=60, stale-while-revalidate=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // For normal URL/path images, redirect to the actual source.
    if (image.startsWith("https://") || image.startsWith("http://")) {
      return NextResponse.redirect(image, 302);
    }
    if (image.startsWith("/")) {
      return NextResponse.redirect(new URL(image, request.url), 302);
    }

    return new NextResponse("Not found", { status: 404 });
  } catch (error) {
    console.error("Failed to serve product image:", error);
    return new NextResponse("Error", { status: 500 });
  }
}

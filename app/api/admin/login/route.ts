import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  createSessionToken,
  isAdminConfigured,
  isPasswordCorrect,
  sessionMaxAge,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  let password: unknown;
  try {
    const body: unknown = await request.json();
    password = typeof body === "object" && body !== null
      ? (body as Record<string, unknown>).password
      : undefined;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin is not configured. Add ADMIN_PASSWORD and ADMIN_SESSION_SECRET to your environment variables.",
      },
      { status: 503 },
    );
  }

  if (!isPasswordCorrect(password)) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = await createSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL_ENV === "production",
    path: "/",
    maxAge: sessionMaxAge(),
  });
  return response;
}

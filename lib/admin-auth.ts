/**
 * Server-only admin authentication helpers.
 * The password is never sent to the browser — it is checked in a Route Handler.
 * Override with the ADMIN_PASSWORD environment variable in production.
 */
export const ADMIN_COOKIE = "bms_admin_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET ?? "";

export function isAdminConfigured(): boolean {
  return ADMIN_PASSWORD.length > 0 && SESSION_SECRET.length > 0;
}

export function isPasswordCorrect(password: unknown): boolean {
  return (
    ADMIN_PASSWORD.length > 0 &&
    typeof password === "string" &&
    password === ADMIN_PASSWORD
  );
}

export function sessionMaxAge(): number {
  return SESSION_MAX_AGE;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const withPadding = padded + "=".repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(withPadding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  if (!SESSION_SECRET) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(): Promise<string> {
  const issuedAt = Date.now().toString();
  const key = await getKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(issuedAt));
  return `${issuedAt}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(token?: string): Promise<boolean> {
  if (!token) return false;

  const [issuedAt, signature] = token.split(".");
  if (!issuedAt || !signature) return false;

  const age = Date.now() - Number(issuedAt);
  if (!Number.isFinite(age) || age < 0 || age > SESSION_MAX_AGE * 1000) return false;

  try {
    const key = await getKey();
    return await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(issuedAt),
    );
  } catch {
    return false;
  }
}

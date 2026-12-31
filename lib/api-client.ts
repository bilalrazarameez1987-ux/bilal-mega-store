/** Small JSON fetch helper for client components. */
export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const isAdminRequest = url.includes("/api/admin/");
  const isMutation = method !== "GET";
  const cache = init?.cache ?? (isAdminRequest || isMutation ? "no-store" : "default");

  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
    cache,
  });

  const body = (await response.json().catch(() => null)) as { error?: string; code?: string } | T | null;

  if (!response.ok) {
    const messageFromBody =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : null;

    if (messageFromBody) {
      throw new Error(messageFromBody);
    }

    if (response.status === 413) {
      throw new Error("Image is too large to upload. Please choose a smaller photo.");
    }
    if (response.status === 401) {
      throw new Error("Your admin session expired. Please log in again.");
    }

    throw new Error("Request failed. Please try again.");
  }

  return body as T;
}

export function postJson<T>(url: string, body: unknown): Promise<T> {
  return requestJson<T>(url, { method: "POST", body: JSON.stringify(body) });
}

/** Server-side error carrying an HTTP status for API route handlers. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function readErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Returns a clear message when Neon/Postgres is unavailable due to quota/suspension. */
export function readDatabaseQuotaMessage(error: unknown): string | null {
  const detail = readErrorMessage(error, "");
  const lower = detail.toLowerCase();
  const statusCode = (error as { statusCode?: unknown } | null)?.statusCode;

  if (
    statusCode === 402 ||
    lower.includes("http status 402") ||
    lower.includes("exceeded the quota") ||
    lower.includes("quota has been exceeded") ||
    lower.includes("compute time quota") ||
    lower.includes("data transfer quota") ||
    lower.includes("project is suspended") ||
    lower.includes("branch is suspended")
  ) {
    return "Database quota exceeded (Neon). Your Neon project/branch is suspended or over its plan limits. Restore/upgrade the project or increase limits in Neon Console, then retry. Existing data is not deleted.";
  }

  return null;
}

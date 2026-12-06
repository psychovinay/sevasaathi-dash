import { ApiError } from "@/lib/api";
import type { ApiErrorBody } from "@/types/api";

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    const body = err.body as ApiErrorBody | null;
    return body?.error?.message || fallback;
  }
  if (err instanceof TypeError) return "Can't reach the server. Check your connection.";
  return fallback;
}

// Per-field messages from a 409/422 response, keyed by field path ("location.area").
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {};
  const body = err.body as ApiErrorBody | null;
  const out: Record<string, string> = {};
  for (const d of body?.error?.details ?? []) if (!out[d.field]) out[d.field] = d.message;
  return out;
}

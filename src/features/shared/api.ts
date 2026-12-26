import type { ApiErrorCode, ApiError } from "@/lib/types";

export type ApiFailure = {
  ok: false;
  /** NETWORK: no answer arrived, so the request may or may not have reached the server. */
  code: ApiErrorCode | "NETWORK";
  message: string;
  fields: Record<string, string>;
};
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

const TIMEOUT_MS = 20_000;

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<ApiResult<T>> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(path, {
      method: options.method ?? "GET",
      cache: "no-store",
      signal: abort.signal,
      headers: { ...(options.body === undefined ? {} : { "Content-Type": "application/json" }), ...options.headers },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
    if (response.ok && data !== undefined) return { ok: true, data: data as T };
    const error = (data as ApiError | undefined)?.error;
    return {
      ok: false,
      code: error?.code ?? "SERVER",
      message: error?.message ?? "Something went wrong on our side. Please try again.",
      fields: error?.fields ?? {},
    };
  } catch {
    return { ok: false, code: "NETWORK", message: "We can't reach the kitchen. Check your internet connection.", fields: {} };
  } finally {
    clearTimeout(timer);
  }
}

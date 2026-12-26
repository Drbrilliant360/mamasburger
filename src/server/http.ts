import type { ApiError, ApiErrorCode } from "@/lib/types";
import { trustedHops } from "./client";

/** An expected failure, with a message fit to show a customer. */
export class Problem extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
    readonly headers?: Record<string, string>,
  ) {
    super(message);
    this.name = "Problem";
  }
}

export const invalid = (message: string, fields?: Record<string, string>) =>
  new Problem(400, "INVALID", message, fields);

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Messages are left out on purpose: they can repeat what a customer typed. */
function logUnexpected(request: Request, error: unknown) {
  const e = error instanceof Error ? error : new Error("Non-error thrown");
  const code = (e as { code?: unknown }).code;
  const frames = e.stack?.split("\n").filter((l) => /^\s+at /.test(l)).slice(0, 6).join("\n") ?? "";
  // The path is left out too, because it can hold an order token.
  console.error(`[api] ${request.method} failed: ${e.name}${typeof code === "string" ? ` ${code}` : ""}\n${frames}`);
}

/** Wraps every handler: blocks cross-site writes and turns every failure into an ApiError. */
export function route<P = Record<string, never>>(handler: (request: Request, params: P) => Response | Promise<Response>) {
  return async (request: Request, context: { params: Promise<P> }): Promise<Response> => {
    try {
      if (request.method !== "GET" && request.method !== "HEAD") assertSameOrigin(request);
      return await handler(request, await context.params);
    } catch (error) {
      if (error instanceof Problem) {
        const body: ApiError = { error: { code: error.code, message: error.message, fields: error.fields } };
        return json(body, error.status, error.headers);
      }
      logUnexpected(request, error);
      const body: ApiError = {
        error: { code: "SERVER", message: "Something went wrong on our side. Please try again." },
      };
      return json(body, 500);
    }
  };
}

/**
 * Browsers set Sec-Fetch-Site themselves, so it decides when present. Older browsers and plain HTTP
 * fall back to Origin. Requests with neither are not from a web page and carry no one's cookies.
 */
export function assertSameOrigin(request: Request): void {
  const blocked = new Problem(403, "NOT_ALLOWED", "This request was blocked. Please use our website.");
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    if (site !== "same-origin" && site !== "none") throw blocked;
    return;
  }
  const origin = request.headers.get("origin");
  if (!origin) return;
  const forwarded = trustedHops() > 0 ? request.headers.get("x-forwarded-host") : null;
  const host = forwarded?.split(",").at(-1)?.trim() || request.headers.get("host");
  let originHost: string | undefined;
  try {
    originHost = new URL(origin).host;
  } catch {
    // "null" and other opaque origins.
  }
  if (!originHost || originHost !== host?.toLowerCase()) throw blocked;
}

const MAX_BODY = 64 * 1024;

const isJson = (request: Request) =>
  request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() === "application/json";

const notJson = () => new Problem(415, "INVALID", "Send this request as JSON.");

/** For actions without input. A missing body is fine; anything sent must be JSON. */
export function assertNoForm(request: Request): void {
  if (request.headers.has("content-type") && !isJson(request)) throw notJson();
}

export async function readJson(request: Request, maxBytes = MAX_BODY): Promise<unknown> {
  if (!isJson(request)) throw notJson();
  const tooLarge = () => new Problem(413, "INVALID", "This request is too large.");
  if (Number(request.headers.get("content-length")) > maxBytes) throw tooLarge();

  // Counted while reading, because Content-Length can be missing or wrong.
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw invalid("We couldn't read this request. Please try again.");
  }
}

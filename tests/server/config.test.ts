import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function headersFor(source: string) {
  const { default: config } = await import("../../next.config");
  const rule = (await config.headers!()).find((r) => r.source === source)!;
  return Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
}

it("is strict in production", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const headers = await headersFor("/:path*");
  expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  expect(headers["Content-Security-Policy"]).not.toMatch(/unsafe-eval|ws:/);
  expect(headers["Strict-Transport-Security"]).toBeDefined();
});
it.each([
  ["", "", true],
  ["yes", "", true],
  ["1", "", false],
  ["", "phase-production-build", false],
])("warns at start when visitors cannot be told apart: TRUST_PROXY=%j, phase %j", async (hops, phase, warned) => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("TRUST_PROXY", hops);
  vi.stubEnv("NEXT_PHASE", phase);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  await import("../../next.config");
  expect(warn.mock.calls.flat().join()).toEqual(warned ? expect.stringContaining("TRUST_PROXY") : "");
  warn.mockRestore();
});
it("resizes only our own photos, so nobody can write to the log", async () => {
  const { default: config } = await import("../../next.config");
  const { hasLocalMatch } = await import("next/dist/shared/lib/match-local-pattern");
  const allowed = (url: string) => hasLocalMatch(config.images!.localPatterns!, url);
  for (const url of ["/images/logo.webp", "/images/burger-cheese.webp"]) expect(allowed(url)).toBe(true);
  for (const url of ["/images/x\n[api] fake.webp", "/images/x%0afake.webp", "/api/orders/x", "/images/logo.webp?x=%0a"]) {
    expect(allowed(url)).toBe(false);
  }
});
it("allows development tools only in development", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const headers = await headersFor("/:path*");
  expect(headers["Content-Security-Policy"]).toContain("'unsafe-eval'");
  expect(headers["Strict-Transport-Security"]).toBeUndefined();
});
it.each(["/order/:path*", "/staff/:path*"])("keeps %s private", async (source) => {
  expect(await headersFor(source)).toEqual({
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
});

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

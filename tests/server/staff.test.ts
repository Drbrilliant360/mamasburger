import Database from "better-sqlite3";
import { describe, expect, it, vi } from "vitest";
import type { OrderStatus, StaffOrder } from "@/lib/types";
import { closeDb } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/password";
import { clientAddress } from "@/server/client";
import { api, failure, place, request, signIn, useServer } from "./helpers";

useServer();

const newOrder = async (cookie: string, type: "delivery" | "takeaway" = "delivery"): Promise<StaffOrder & { token: string }> => {
  const { token } = await place({ type });
  return { ...(await (await api.list(cookie)).json()).orders[0], token };
};

describe("signing in", () => {
  it("sets a strict cookie that opens the staff API", async () => {
    const response = await api.login();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toMatch(/^staff=[\w-]{43}; Path=\/; HttpOnly; SameSite=Strict; Max-Age=43200$/);
    expect((await api.list(cookie.split(";")[0])).status).toBe(200);
  });
  it("adds Secure and the __Host- prefix in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const cookie = (await api.login()).headers.get("set-cookie")!;
    expect(cookie).toMatch(/^__Host-staff=.*; Secure$/);
    expect((await api.list(cookie.split(";")[0])).status).toBe(200);
  });
  it("refuses a wrong password", async () => {
    const response = await api.login("wrong");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await failure(response)).toMatchObject({ status: 401, code: "UNAUTHORIZED" });
  });
  it.each([
    ["STAFF_PASSWORD_HASH", ""],
    ["STAFF_PASSWORD_HASH", "plain password"],
    ["SESSION_SECRET", ""],
    ["SESSION_SECRET", "short"],
  ])("refuses everyone and logs why when %s is %j", async (name, value) => {
    const cookie = await signIn();
    vi.stubEnv(name, value);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const password of ["a long test password", "admin"]) expect((await api.login(password)).status).toBe(401);
    expect(log.mock.calls[0]![0]).toContain("STAFF_PASSWORD_HASH");
    expect((await api.list(cookie)).status).toBe(401);
  });
  it("allows 8 tries per address, and a success clears the count", async () => {
    vi.stubEnv("TRUST_PROXY", "1");
    const ip = { "x-forwarded-for": "9.9.9.9" };
    for (let i = 0; i < 7; i++) expect((await api.login("wrong", ip)).status).toBe(401);
    expect((await api.login(undefined, ip)).status).toBe(200);
    for (let i = 0; i < 8; i++) expect((await api.login("wrong", ip)).status).toBe(401);
    expect(await failure(await api.login(undefined, ip))).toMatchObject({ status: 429, code: "RATE_LIMITED" });
    expect((await api.login(undefined, { "x-forwarded-for": "9.9.9.8" })).status).toBe(200);
  });
  it("does not check many passwords at once", async () => {
    const statuses = (await Promise.all(Array.from({ length: 12 }, () => api.login("wrong")))).map((r) => r.status);
    expect(statuses.filter((s) => s === 401)).toHaveLength(4);
    expect(statuses.filter((s) => s === 429)).toHaveLength(8);
  });
});

describe("sessions", () => {
  it("every staff endpoint needs one", async () => {
    for (const cookie of ["", "staff=x", `staff=${"A".repeat(43)}`]) {
      for (const r of [await api.list(cookie), await api.move(cookie, 1, "ready"), await api.soldOut(cookie, "fries", true)]) {
        expect(await failure(r)).toMatchObject({ status: 401, code: "UNAUTHORIZED" });
      }
    }
  });
  it("end after 12 hours", async () => {
    const cookie = await signIn();
    const start = Date.now();
    vi.setSystemTime(start + 12 * 3600_000 - 1);
    expect((await api.list(cookie)).status).toBe(200);
    vi.setSystemTime(start + 12 * 3600_000);
    expect((await api.list(cookie)).status).toBe(401);
  });
  it("end at logout, for good, and leave other devices signed in", async () => {
    const [one, two] = [await signIn(), await signIn()];
    const response = await api.logout({ cookie: one });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await api.list(one)).status).toBe(401);
    expect((await api.list(two)).status).toBe(200);
    expect((await api.logout()).status).toBe(200);
  });
  it("end when the password or secret changes", async () => {
    const cookie = await signIn();
    vi.stubEnv("SESSION_SECRET", "t".repeat(43));
    expect((await api.list(cookie)).status).toBe(401);
    vi.stubEnv("SESSION_SECRET", "s".repeat(43));
    vi.stubEnv("STAFF_PASSWORD_HASH", await hashPassword("another password"));
    expect((await api.list(cookie)).status).toBe(401);
  });
});

describe("orders", () => {
  it("show contact details, newest first, split into active and done", async () => {
    const cookie = await signIn();
    const first = await newOrder(cookie);
    const second = await newOrder(cookie, "takeaway");
    expect(first).toMatchObject({ name: "Asha Mwinyi", phone: "+255712345678", area: "Masaki", note: "Call on arrival" });
    expect(second).not.toHaveProperty("area");
    const ids = async (view: string) =>
      (await (await api.list(cookie, view)).json()).orders.map((o: StaffOrder) => o.id);
    expect(await ids("active")).toEqual([second.id, first.id]);
    await api.move(cookie, first.id, "cancelled");
    expect(await ids("active")).toEqual([second.id]);
    expect(await ids("done")).toEqual([first.id]);
    expect((await api.list(cookie, "all")).status).toBe(400);
  });
  it("lists at most 50 done orders", async () => {
    const cookie = await signIn();
    for (let i = 0; i < 52; i++) {
      const { token } = await place({ phone: `07120000${10 + i}` });
      await api.cancel(token);
    }
    expect((await (await api.list(cookie, "done")).json()).orders).toHaveLength(50);
  });

  const ALL: OrderStatus[] = ["placed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"];
  const path = {
    delivery: ["placed", "preparing", "ready", "out_for_delivery", "completed"],
    takeaway: ["placed", "preparing", "ready", "completed"],
  } as const;
  it.each(["delivery", "takeaway"] as const)("%s: only the agreed moves work", async (type) => {
    const cookie = await signIn();
    const order = await newOrder(cookie, type);
    const raw = new Database(process.env.DATABASE_PATH!);
    const reset = raw.prepare("UPDATE orders SET status = ? WHERE id = ?");
    const steps: readonly OrderStatus[] = path[type];
    for (const from of [...steps, "cancelled" as const]) {
      const next = steps[steps.indexOf(from) + 1];
      const finished = from === "completed" || from === "cancelled";
      for (const to of ALL) {
        reset.run(from, order.id);
        const allowed = !finished && (to === next || to === "cancelled");
        const response = await api.move(cookie, order.id, to);
        expect([from, to, response.status]).toEqual([from, to, allowed ? 200 : 409]);
        const body = await response.json();
        expect(allowed ? body.status : body.error.code).toBe(allowed ? to : "NOT_ALLOWED");
      }
    }
    raw.close();
  });

  it("only one of two people wins the same move", async () => {
    const cookie = await signIn();
    const order = await newOrder(cookie);
    const both = await Promise.all([api.move(cookie, order.id, "preparing"), api.move(cookie, order.id, "preparing")]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  });
  it("a customer's cancel and a staff start cannot both win", async () => {
    const cookie = await signIn();
    for (const customerFirst of [true, false]) {
      const order = await newOrder(cookie);
      const cancel = () => api.cancel(order.token);
      const start = () => api.move(cookie, order.id, "preparing");
      const results = await Promise.all(customerFirst ? [cancel(), start()] : [start(), cancel()]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    }
  });
  it("answers 404 for unknown orders and 400 for unknown statuses", async () => {
    const cookie = await signIn();
    for (const id of ["999", "0", "abc", "1e3", "9".repeat(30)]) expect((await api.move(cookie, id, "ready")).status).toBe(404);
    expect((await api.move(cookie, 1, "eaten")).status).toBe(400);
  });
});

it("sold-out items: unknown is 404, wrong type is 400, the state survives a restart", async () => {
  const cookie = await signIn();
  expect((await api.soldOut(cookie, "pizza", true)).status).toBe(404);
  expect((await api.soldOut(cookie, "fries", "yes")).status).toBe(400);
  for (let i = 0; i < 2; i++) expect(await (await api.soldOut(cookie, "fries", true)).json()).toEqual({ ok: true });
  closeDb();
  const { items } = await (await api.menu()).json();
  expect(items.filter((i: { soldOut: boolean }) => i.soldOut).map((i: { id: string }) => i.id)).toEqual(["fries"]);
});

it("checks passwords", async () => {
  const hash = await hashPassword("pässword");
  expect(hash).not.toContain("$");
  expect(await verifyPassword("pa\u0308ssword", hash)).toBe(true);
  expect(await verifyPassword("password", hash)).toBe(false);
  expect(await verifyPassword("x", "nonsense")).toBe(false);
});

describe("caller address", () => {
  const address = (value?: string) => clientAddress(request("GET", "/", undefined, value ? { "x-forwarded-for": value } : {}));
  it("is unknown unless a proxy is trusted", () => expect(address("1.2.3.4")).toBeNull());
  it("counts trusted proxies from the right", () => {
    vi.stubEnv("TRUST_PROXY", "1");
    expect(address("1.2.3.4, 5.6.7.8")).toBe("5.6.7.8");
    expect(address("::ffff:5.6.7.8")).toBe("5.6.7.8");
    expect(address("nonsense")).toBeNull();
    // A proxy that forgets the header: everyone would look like one visitor with one small limit.
    for (const own of ["127.0.0.1", "::ffff:127.0.0.1", "::1"]) expect(address(own)).toBeNull();
    expect(address()).toBeNull();
    expect(address("2001:db8:0:1:aaaa::1")).toBe(address("2001:DB8::1:bbbb:0:0:2"));
    vi.stubEnv("TRUST_PROXY", "2");
    expect(address("1.2.3.4, 5.6.7.8, 9.9.9.9")).toBe("5.6.7.8");
    expect(address("9.9.9.9")).toBeNull();
  });
});

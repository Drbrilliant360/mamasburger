import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { describe, expect, it, vi } from "vitest";
import { menuItems } from "@/data/menu";
import { closeDb, getDb, openDb, SCHEMA_VERSION } from "@/server/db";
import * as orders from "@/app/api/orders/route";
import { api, dar, failure, orderInput, place, request, signIn, useServer } from "./helpers";

useServer();
const count = () => getDb().prepare("SELECT count(*) FROM orders").pluck().get();

describe("menu", () => {
  it("returns every item with sold-out state and hours, and answers 304 when unchanged", async () => {
    const response = await api.menu();
    const body = await response.json();
    expect(response.headers.get("cache-control")).toBe("public, no-cache");
    expect(body.items).toHaveLength(menuItems.length);
    expect(body.items.every((i: { soldOut: boolean }) => i.soldOut === false)).toBe(true);
    expect(body.status.open).toBe(true);
    const etag = response.headers.get("etag")!;
    expect((await api.menu({ "if-none-match": etag })).status).toBe(304);
    await api.soldOut(await signIn(), "fries", true);
    expect((await api.menu({ "if-none-match": etag })).status).toBe(200);
  });
});

describe("placing an order", () => {
  it("stores the server's own prices and shows them through the private link", async () => {
    const response = await api.create();
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { token, number } = await response.json();
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(number).toMatch(/^[A-Z]\d{3}$/);

    const shown = await api.get(token);
    expect(shown.headers.get("cache-control")).toBe("no-store");
    const order = await shown.json();
    expect(order).toMatchObject({ number, status: "placed", type: "delivery", payment: "cash", total: 32000, canCancel: true });
    expect(order.lines[0]).toMatchObject({ name: "Beef Classic Smash", unitPrice: 15500, lineTotal: 31000, note: "No tomato" });
    expect(order.createdAt).toBe("2026-12-28T09:00:00.000Z");
  });

  it("shows no personal data through the link", async () => {
    const { token } = await place();
    const text = await (await api.get(token)).text();
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(
      ["canCancel", "createdAt", "lines", "number", "payment", "status", "total", "type", "updatedAt"],
    );
    for (const secret of ["Asha", "Mwinyi", "712345678", "Masaki", "Blue gate", "Call on arrival"]) {
      expect(text).not.toContain(secret);
    }
  });

  it("keeps neither the token nor the key in the database", async () => {
    const key = randomUUID();
    const { token } = await (await api.create(orderInput(), { "idempotency-key": key })).json();
    const row = JSON.stringify(getDb().prepare("SELECT * FROM orders").get());
    expect(row).not.toContain(token);
    expect(row).not.toContain(key);
  });

  it.each([
    ["a changed total", { expectedTotal: 1000 }, 409, "PRICE_CHANGED"],
    ["an unknown item", { lines: [{ itemId: "pizza", quantity: 1, optionIds: [] }] }, 400, "INVALID"],
    ["another item's option", { lines: [{ itemId: "water", quantity: 1, optionIds: ["fries-size-1"] }] }, 400, "INVALID"],
    ["no size", { lines: [{ itemId: "fries", quantity: 1, optionIds: [] }] }, 400, "INVALID"],
    ["two sizes", { lines: [{ itemId: "fries", quantity: 1, optionIds: ["fries-size-1", "fries-size-2"] }] }, 400, "INVALID"],
    ["a negative quantity", { lines: [{ itemId: "water", quantity: -1, optionIds: [] }] }, 400, "INVALID"],
    ["too many", { lines: [{ itemId: "water", quantity: 21, optionIds: [] }] }, 400, "INVALID"],
  ])("refuses %s", async (_, over, status, code) => {
    expect(await failure(await api.create(orderInput(over)))).toMatchObject({ status, code });
    expect(count()).toBe(0);
  });

  it("refuses sold-out items until they are back", async () => {
    const cookie = await signIn();
    await api.soldOut(cookie, "water", true);
    const refused = await failure(await api.create());
    expect(refused).toMatchObject({ status: 409, code: "SOLD_OUT" });
    expect(refused.message).toContain("Water");
    await api.soldOut(cookie, "water", false);
    expect((await api.create()).status).toBe(201);
  });

  it("refuses when closed, and says when we open", async () => {
    vi.setSystemTime(dar("2026-12-27", "13:00:00"));
    const refused = await failure(await api.create());
    expect(refused).toMatchObject({ status: 409, code: "CLOSED" });
    expect(refused.message).toContain("Opens Monday 11:00 AM");
  });

  it("gives different numbers to open orders", async () => {
    const numbers = new Set<string>();
    for (let i = 0; i < 40; i++) numbers.add((await place({ phone: `07120000${10 + i}` })).number);
    expect(numbers.size).toBe(40);
  });
});

describe("sending the same order again", () => {
  it("returns the first result, even later when closed and sold out", async () => {
    const headers = { "idempotency-key": randomUUID() };
    const first = await (await api.create(orderInput(), headers)).json();
    await api.soldOut(await signIn(), "water", true);
    vi.setSystemTime(dar("2026-12-29", "03:00:00"));
    // The same details typed another way are the same order.
    const again = await api.create(orderInput({ phone: "+255712345678" }), headers);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual(first);
    expect((await api.get(first.token)).status).toBe(200);
    expect(count()).toBe(1);
  });

  it("refuses the same key with other details, without revealing the first order", async () => {
    const headers = { "idempotency-key": randomUUID() };
    const first = await (await api.create(orderInput(), headers)).json();
    for (const over of [{ phone: "0713000000" }, { name: "Someone Else" }, { note: "x" }, { expectedTotal: 5 }]) {
      const response = await api.create(orderInput(over), headers);
      const text = await response.clone().text();
      expect(await failure(response)).toMatchObject({ status: 409, code: "INVALID" });
      expect(text).not.toContain(first.token);
      expect(text).not.toContain(first.number);
    }
    expect(count()).toBe(1);
  });

  it("makes one order from many requests at once", async () => {
    const headers = { "idempotency-key": randomUUID() };
    const responses = await Promise.all(Array.from({ length: 10 }, () => api.create(orderInput(), headers)));
    expect(responses.map((r) => r.status).sort()).toEqual([...Array(9).fill(200), 201]);
    const tokens = await Promise.all(responses.map(async (r) => (await r.json()).token));
    expect(new Set(tokens).size).toBe(1);
    expect(count()).toBe(1);
  });

  it("lets a refused order be fixed and sent with the same key", async () => {
    const headers = { "idempotency-key": randomUUID() };
    expect((await api.create(orderInput({ expectedTotal: 1 }), headers)).status).toBe(409);
    expect((await api.create(orderInput(), headers)).status).toBe(201);
  });

  it("needs a key", async () => {
    expect(await failure(await api.create(orderInput(), { "idempotency-key": "" }))).toMatchObject({ status: 400, code: "INVALID" });
  });
});

describe("customer links", () => {
  it("answers 404 for unknown and malformed tokens", async () => {
    for (const token of ["A".repeat(43), "x", "' OR 1=1 --"]) {
      expect(await failure(await api.get(token))).toMatchObject({ status: 404, code: "NOT_FOUND" });
      expect(await failure(await api.cancel(token))).toMatchObject({ status: 404, code: "NOT_FOUND" });
    }
  });

  it("cancels while placed, and a repeat is harmless", async () => {
    const { token } = await place();
    const cancelled = await (await api.cancel(token)).json();
    expect(cancelled).toMatchObject({ status: "cancelled", canCancel: false });
    expect(cancelled).not.toHaveProperty("name");
    expect((await api.cancel(token)).status).toBe(200);
  });

  it("does not cancel once preparing", async () => {
    const { token } = await place();
    const cookie = await signIn();
    const { orders: list } = await (await api.list(cookie)).json();
    await api.move(cookie, list[0].id, "preparing");
    expect(await failure(await api.cancel(token))).toMatchObject({ status: 409, code: "NOT_ALLOWED" });
    expect(await (await api.get(token)).json()).toMatchObject({ status: "preparing", canCancel: false });
  });
});

describe("requests", () => {
  const send = (body: string, headers: Record<string, string>) =>
    orders.POST(request("POST", "/api/orders", body, { "idempotency-key": randomUUID(), ...headers }), { params: Promise.resolve({}) });

  it("accepts only JSON", async () => {
    const body = JSON.stringify(orderInput());
    for (const type of ["text/plain", "application/x-www-form-urlencoded", "application/jsonx"]) {
      expect(await failure(await send(body, { "content-type": type }))).toMatchObject({ status: 415, code: "INVALID" });
    }
    expect((await send(body, { "content-type": "application/json; charset=utf-8" })).status).toBe(201);
  });
  it("refuses broken JSON and very large bodies", async () => {
    expect(await failure(await send("{", {}))).toMatchObject({ status: 400, code: "INVALID" });
    expect(await failure(await send(JSON.stringify("x".repeat(70_000)), {}))).toMatchObject({ status: 413 });
  });

  it.each([
    [{ "sec-fetch-site": "cross-site" }, 403],
    [{ "sec-fetch-site": "same-site" }, 403],
    [{ origin: "https://evil.example" }, 403],
    [{ origin: "null" }, 403],
    [{ origin: "http://localhost" }, 201],
    [{ "sec-fetch-site": "same-origin", origin: "https://public.example" }, 201],
  ])("cross-site check: %j gives %i", async (headers, status) => {
    expect((await api.create(orderInput(), headers as Record<string, string>)).status).toBe(status);
  });
  it("blocks cross-site cancel, login and logout too", async () => {
    const evil = { "sec-fetch-site": "cross-site" };
    const { token } = await place();
    for (const response of [await api.cancel(token, evil), await api.login(undefined, evil), await api.logout(evil)]) {
      expect(await failure(response)).toMatchObject({ status: 403, code: "NOT_ALLOWED" });
    }
  });

  it("hides internal errors, and logs no personal data or token", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { token } = await place();
    getDb().exec("DROP TABLE orders");
    const text = await (await api.create()).text();
    expect(JSON.parse(text).error.code).toBe("SERVER");
    expect((await api.get(token)).status).toBe(500);
    const logged = JSON.stringify(log.mock.calls);
    expect(log).toHaveBeenCalledTimes(2);
    for (const secret of ["Asha", "712345678", "Masaki", token]) expect(logged).not.toContain(secret);
    expect(text).not.toMatch(/sqlite|table/i);
  });
});

describe("rate limits", () => {
  const from = (ip: string) => ({ "x-forwarded-for": ip });
  it("limits orders per phone, without counting repeats", async () => {
    const headers = { "idempotency-key": randomUUID() };
    for (let i = 0; i < 10; i++) await api.create(orderInput(), headers);
    for (let i = 0; i < 5; i++) await place();
    const response = await api.create();
    expect(Number(response.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(await failure(response)).toMatchObject({ status: 429, code: "RATE_LIMITED" });
    expect((await api.create(orderInput({ phone: "0713000000" }))).status).toBe(201);
    vi.setSystemTime(Date.now() + 61 * 60_000);
    expect((await api.create()).status).toBe(201);
  });
  it("limits order attempts per address, using the entry our proxy added", async () => {
    vi.stubEnv("TRUST_PROXY", "1");
    for (let i = 0; i < 60; i++) expect((await api.create({}, from(`6.6.6.${i}, 9.9.9.9`))).status).toBe(400);
    expect((await api.create({}, from("1.1.1.1, 9.9.9.9"))).status).toBe(429);
    expect((await api.create({}, from("9.9.9.9, 8.8.8.8"))).status).toBe(400);
  });
  it("stops one address flooding the kitchen with a new phone number each time", async () => {
    vi.stubEnv("TRUST_PROXY", "1");
    const flood = (i: number, ip: string) => api.create(orderInput({ phone: `07120000${10 + i}` }), from(ip));
    for (let i = 0; i < 15; i++) expect((await flood(i, "9.9.9.9")).status).toBe(201);
    expect(await failure(await flood(15, "9.9.9.9"))).toMatchObject({ status: 429, code: "RATE_LIMITED" });
    expect(count()).toBe(15);
    expect((await flood(16, "8.8.8.8")).status).toBe(201);
  });
  it("limits lookups and cancels", async () => {
    vi.stubEnv("TRUST_PROXY", "1");
    for (let i = 0; i < 300; i++) await api.get("x", from("9.9.9.9"));
    expect((await api.get("x", from("9.9.9.9"))).status).toBe(429);
    for (let i = 0; i < 30; i++) await api.cancel("x", from("9.9.9.9"));
    expect((await api.cancel("x", from("9.9.9.9"))).status).toBe(429);
  });
});

describe("database file", () => {
  it("is set up as intended and keeps orders after a restart", async () => {
    const { token } = await place();
    const pragma = (name: string) => getDb().pragma(name, { simple: true });
    expect([pragma("journal_mode"), pragma("foreign_keys"), pragma("busy_timeout"), pragma("synchronous")]).toEqual(["wal", 1, 5000, 2]);
    expect(pragma("user_version")).toBe(SCHEMA_VERSION);
    closeDb();
    expect((await api.get(token)).status).toBe(200);
  });
  it.skipIf(process.platform === "win32")("cannot be read by other users, even in a shared folder", () => {
    const path = process.env.DATABASE_PATH!;
    mkdirSync(dirname(path), { mode: 0o755 });
    getDb();
    for (const end of ["", "-wal", "-shm"]) expect(statSync(path + end).mode & 0o077).toBe(0);
  });
  it("refuses a database from a newer version", () => {
    getDb();
    closeDb();
    const path = process.env.DATABASE_PATH!;
    const raw = new Database(path);
    raw.pragma("user_version = 99");
    raw.close();
    expect(() => openDb(path)).toThrow(/newer/);
  });
  it("is not opened just by importing the server", () => {
    expect(() => readFileSync(process.env.DATABASE_PATH!)).toThrow();
  });
});

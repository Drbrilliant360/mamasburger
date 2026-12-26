import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, vi } from "vitest";
import type { CreateOrderInput, OrderStatus } from "@/lib/types";
import { closeDb } from "@/server/db";
import { hashPassword } from "@/server/password";
import { resetRateLimits } from "@/server/rate-limit";
import * as orders from "@/app/api/orders/route";
import * as order from "@/app/api/orders/[token]/route";
import * as cancelRoute from "@/app/api/orders/[token]/cancel/route";
import * as login from "@/app/api/staff/login/route";
import * as logout from "@/app/api/staff/logout/route";
import * as staffOrders from "@/app/api/staff/orders/route";
import * as staffOrder from "@/app/api/staff/orders/[id]/route";
import * as staffItem from "@/app/api/staff/items/[id]/route";
import * as menu from "@/app/api/menu/route";

export const PASSWORD = "a long test password";
const passwordHash = await hashPassword(PASSWORD);

/** Dar es Salaam is UTC+3 all year. 2026-12-28 is a Monday. */
export const dar = (day: string, time: string) => new Date(`${day}T${time}+03:00`);
export const MONDAY_NOON = dar("2026-12-28", "12:00:00");

/** A fresh database file for each test, with the clock at Monday noon. */
export function useServer() {
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "mamas-test-"));
    vi.stubEnv("DATABASE_PATH", join(folder, "sub", "orders.db"));
    vi.stubEnv("STAFF_PASSWORD_HASH", passwordHash);
    vi.stubEnv("SESSION_SECRET", "s".repeat(43));
    vi.stubEnv("TRUST_PROXY", "");
    vi.stubEnv("ORDERS_IGNORE_HOURS", "");
    vi.useFakeTimers({ toFake: ["Date"], now: MONDAY_NOON });
    resetRateLimits();
  });
  afterEach(() => {
    closeDb();
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.restoreAllMocks();
    rmSync(folder, { recursive: true, force: true });
  });
}

export const orderInput = (over: Partial<CreateOrderInput> = {}): CreateOrderInput => ({
  type: "delivery",
  payment: "cash",
  name: "Asha Mwinyi",
  phone: "0712 345 678",
  area: "Masaki",
  addressDetails: "Blue gate, Haile Selassie Road",
  note: "Call on arrival",
  // 13,000 + 2,500 for the double, twice, and one water.
  lines: [
    { itemId: "smash-classic", quantity: 2, optionIds: ["smash-classic-size-2", "smash-classic-extra-onion"], note: "No tomato" },
    { itemId: "water", quantity: 1, optionIds: [] },
  ],
  expectedTotal: 32000,
  ...over,
});

type Headers = Record<string, string>;

export const request = (method: string, path: string, body?: unknown, headers: Headers = {}) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { host: "localhost", ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });

const none = { params: Promise.resolve({}) };
const withId = (id: string) => ({ params: Promise.resolve({ id }) });
const withToken = (token: string) => ({ params: Promise.resolve({ token }) });

export const api = {
  menu: (headers?: Headers) => menu.GET(request("GET", "/api/menu", undefined, headers), none),
  create: (body: unknown = orderInput(), headers: Headers = {}) =>
    orders.POST(request("POST", "/api/orders", body, { "idempotency-key": randomUUID(), ...headers }), none),
  get: (token: string, headers?: Headers) => order.GET(request("GET", `/api/orders/${token}`, undefined, headers), withToken(token)),
  cancel: (token: string, headers?: Headers) =>
    cancelRoute.POST(request("POST", `/api/orders/${token}/cancel`, undefined, headers), withToken(token)),
  login: (password: unknown = PASSWORD, headers?: Headers) =>
    login.POST(request("POST", "/api/staff/login", { password }, headers), none),
  logout: (headers?: Headers) => logout.POST(request("POST", "/api/staff/logout", undefined, headers), none),
  list: (cookie = "", view = "active") =>
    staffOrders.GET(request("GET", `/api/staff/orders?view=${view}`, undefined, { cookie }), none),
  move: (cookie: string, id: number | string, status: OrderStatus | string) =>
    staffOrder.PATCH(request("PATCH", `/api/staff/orders/${id}`, { status }, { cookie }), withId(String(id))),
  soldOut: (cookie: string, id: string, soldOut: unknown) =>
    staffItem.PATCH(request("PATCH", `/api/staff/items/${id}`, { soldOut }, { cookie }), withId(id)),
};

export async function signIn(): Promise<string> {
  const response = await api.login();
  return response.headers.get("set-cookie")!.split(";")[0]!;
}

export async function place(over: Partial<CreateOrderInput> = {}): Promise<{ token: string; number: string }> {
  const response = await api.create(orderInput(over));
  if (response.status !== 201) throw new Error(`Order refused: ${await response.text()}`);
  return response.json();
}

export async function failure(response: Response) {
  const { error } = await response.json();
  return { status: response.status, code: error.code, message: error.message, fields: error.fields };
}

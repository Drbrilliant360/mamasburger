import { createHash, hkdfSync, randomBytes, randomInt } from "node:crypto";
import { menuItems } from "@/data/menu";
import { orderTotal, priceLine } from "@/lib/pricing";
import type {
  CreateOrderInput,
  CreateOrderResponse,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PricedLine,
  PublicOrder,
  StaffOrder,
} from "@/lib/types";
import type { Db } from "./db";
import { openStatus } from "./hours";
import { invalid, Problem } from "./http";
import { soldOutIds } from "./menu";
import { hit, hitClient, limits } from "./rate-limit";

interface Row {
  id: number;
  number: string;
  token_salt: string;
  request_hash: string;
  status: OrderStatus;
  type: OrderType;
  payment: PaymentMethod;
  name: string;
  phone: string;
  area: string | null;
  address_details: string | null;
  note: string | null;
  lines: string;
  total: number;
  created_at: number;
  updated_at: number;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("base64url");

/**
 * The customer's private link token: 256 bits, made from a random salt we store and the Idempotency-Key,
 * which only the customer's browser has. We keep hashes of both the key and the token. So a repeated
 * request can be given the same token again, but a copy of the database opens nobody's link.
 */
const makeToken = (idempotencyKey: string, salt: string) =>
  Buffer.from(hkdfSync("sha256", idempotencyKey, salt, "order-token", 32)).toString("base64url");

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** The same order gives the same text, whatever order the browser sent keys or options in. */
function fingerprint(o: CreateOrderInput): string {
  const lines = o.lines.map((l) => [l.itemId, l.quantity, [...l.optionIds].sort(), l.note ?? null]);
  const details = [o.type, o.payment, o.name, o.phone, o.area ?? null, o.addressDetails ?? null, o.note ?? null];
  return sha256(JSON.stringify([...details, lines, o.expectedTotal]));
}

// No I, L, O or S: they are easily misheard or misread as numbers.
const LETTERS = "ABCDEFGHJKMNPQRTUVWXYZ";
const NUMBER_REUSE_MS = 7 * 24 * 60 * 60 * 1000;

/** Random, so it says nothing about how many orders there are. Unique among open orders and the last week. */
function newNumber(db: Db, now: number): string {
  const taken = db.prepare(
    `SELECT 1 FROM orders WHERE number = ? AND (created_at > ? OR status NOT IN ('completed', 'cancelled'))`,
  );
  for (let tries = 0; ; tries++) {
    // Longer numbers if the short ones are ever nearly used up.
    const digits = tries < 40 ? randomInt(100, 1000) : randomInt(10_000, 100_000);
    const number = `${LETTERS[randomInt(LETTERS.length)]}${digits}`;
    if (!taken.get(number, now - NUMBER_REUSE_MS)) return number;
  }
}

function priceOrder(input: CreateOrderInput, soldOut: Set<string>): { lines: PricedLine[]; total: number } {
  const lines = input.lines.map((line) => {
    const result = priceLine(line, menuItems);
    if (!result.ok) throw invalid(result.message, { lines: result.message });
    return result.line;
  });
  const missing = [...new Set(lines.filter((l) => soldOut.has(l.itemId)).map((l) => l.name))];
  if (missing.length) {
    throw new Problem(409, "SOLD_OUT", `Sorry, sold out: ${missing.join(", ")}. Remove it from your order to continue.`);
  }
  const total = orderTotal(lines);
  if (total !== input.expectedTotal) {
    throw new Problem(409, "PRICE_CHANGED", "Our prices have changed. Please check the new total and order again.");
  }
  return { lines, total };
}

export function createOrder(
  db: Db,
  input: CreateOrderInput,
  idempotencyKey: string,
  request: Request,
  now = new Date(),
): { created: boolean; result: CreateOrderResponse } {
  const keyHash = sha256(idempotencyKey);
  const requestHash = fingerprint(input);

  // Immediate: takes the write lock first, so two equal requests cannot both find nothing and insert.
  return db
    .transaction(() => {
      const earlier = db
        .prepare<[string], Pick<Row, "number" | "token_salt" | "request_hash">>(
          "SELECT number, token_salt, request_hash FROM orders WHERE idempotency_hash = ?",
        )
        .get(keyHash);
      if (earlier) {
        if (earlier.request_hash !== requestHash) {
          throw new Problem(
            409,
            "INVALID",
            "This order was already sent with other details. Please refresh the page and try again.",
          );
        }
        return {
          created: false,
          result: { token: makeToken(idempotencyKey, earlier.token_salt), number: earlier.number },
        };
      }

      const status = openStatus(now);
      if (!status.open) {
        throw new Problem(409, "CLOSED", `Sorry, we're closed right now. ${status.label.replace(/^Closed\W*/, "")}`.trim());
      }
      const { lines, total } = priceOrder(input, soldOutIds(db));
      hitClient(limits.placed, request);
      hit(limits.phone, input.phone);

      const salt = randomBytes(32).toString("base64url");
      const token = makeToken(idempotencyKey, salt);
      const number = newNumber(db, now.getTime());
      db.prepare(
        `INSERT INTO orders (number, token_hash, token_salt, idempotency_hash, request_hash, type, payment, name, phone,
                             area, address_details, note, lines, total, created_at, updated_at)
         VALUES (@number, @tokenHash, @salt, @keyHash, @requestHash, @type, @payment, @name, @phone,
                 @area, @addressDetails, @note, @lines, @total, @now, @now)`,
      ).run({
        number,
        tokenHash: sha256(token),
        salt,
        keyHash,
        requestHash,
        type: input.type,
        payment: input.payment,
        name: input.name,
        phone: input.phone,
        area: input.area ?? null,
        addressDetails: input.addressDetails ?? null,
        note: input.note ?? null,
        lines: JSON.stringify(lines),
        total,
        now: now.getTime(),
      });
      return { created: true, result: { token, number } };
    })
    .immediate();
}

const shared = (row: Row) => ({
  number: row.number,
  status: row.status,
  type: row.type,
  payment: row.payment,
  lines: JSON.parse(row.lines) as PricedLine[],
  total: row.total,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});

const toPublic = (row: Row): PublicOrder => ({ ...shared(row), canCancel: row.status === "placed" });

const toStaff = (row: Row): StaffOrder => ({
  ...shared(row),
  id: row.id,
  name: row.name,
  phone: row.phone,
  area: row.area ?? undefined,
  addressDetails: row.address_details ?? undefined,
  note: row.note ?? undefined,
});

const notFound = () => new Problem(404, "NOT_FOUND", "We couldn't find this order.");

function findByToken(db: Db, token: string): Row {
  const row = TOKEN.test(token)
    ? db.prepare<[string], Row>("SELECT * FROM orders WHERE token_hash = ?").get(sha256(token))
    : undefined;
  if (!row) throw notFound();
  return row;
}

export const getPublicOrder = (db: Db, token: string): PublicOrder => toPublic(findByToken(db, token));

export function cancelByCustomer(db: Db, token: string, now = Date.now()): PublicOrder {
  db.prepare("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE token_hash = ? AND status = 'placed'").run(
    now,
    sha256(token),
  );
  const row = findByToken(db, token);
  // Already cancelled also counts as success, so a double tap or a retry on a weak connection is not an error.
  if (row.status !== "cancelled") {
    throw new Problem(409, "NOT_ALLOWED", "We've already started this order, so it can't be cancelled here. Please call us.");
  }
  return toPublic(row);
}

/** Which orders may move to each status. Part of the UPDATE itself, so two people acting at once cannot both win. */
const MAY_MOVE_TO: Record<OrderStatus, string> = {
  placed: "0",
  preparing: "status = 'placed'",
  ready: "status = 'preparing'",
  out_for_delivery: "status = 'ready' AND type = 'delivery'",
  completed: "(status = 'out_for_delivery' AND type = 'delivery') OR (status = 'ready' AND type = 'takeaway')",
  cancelled: "status IN ('placed', 'preparing', 'ready', 'out_for_delivery')",
};

export function setStatus(db: Db, id: string, status: OrderStatus, now = Date.now()): StaffOrder {
  if (!/^[1-9][0-9]{0,14}$/.test(id)) throw notFound();
  const changed = db
    .prepare<[OrderStatus, number, number], Row>(
      `UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND (${MAY_MOVE_TO[status]}) RETURNING *`,
    )
    .get(status, now, Number(id));
  if (changed) return toStaff(changed);
  if (!db.prepare("SELECT 1 FROM orders WHERE id = ?").get(Number(id))) throw notFound();
  throw new Problem(409, "NOT_ALLOWED", "This order can't move to that step. It may have just changed, so refresh and check.");
}

export function listOrders(db: Db, view: "active" | "done"): StaffOrder[] {
  const sql =
    view === "active"
      ? "SELECT * FROM orders WHERE status NOT IN ('completed', 'cancelled') ORDER BY id DESC"
      : "SELECT * FROM orders WHERE status IN ('completed', 'cancelled') ORDER BY id DESC LIMIT 50";
  return db.prepare<[], Row>(sql).all().map(toStaff);
}

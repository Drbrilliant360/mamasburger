import { clientAddress } from "./client";
import { Problem } from "./http";

export interface Rule {
  name: string;
  windowMs: number;
  /** Per caller. */
  max: number;
  /** For everyone together, used only when callers cannot be told apart (no TRUST_PROXY). */
  sharedMax: number;
}

const MINUTE = 60_000;

/**
 * Mobile carriers put many customers behind one address, so ordering is generous per address and
 * the tighter limit is per phone number. Tokens cannot be guessed, so lookups are only limited for load.
 */
export const limits = {
  createOrder: { name: "create", windowMs: 10 * MINUTE, max: 60, sharedMax: 300 },
  /** Orders that would really reach the kitchen, so one person cannot flood it by changing the phone number. */
  placed: { name: "placed", windowMs: 10 * MINUTE, max: 15, sharedMax: 100 },
  phone: { name: "phone", windowMs: 60 * MINUTE, max: 6, sharedMax: 6 },
  lookup: { name: "lookup", windowMs: MINUTE, max: 300, sharedMax: 3000 },
  cancel: { name: "cancel", windowMs: MINUTE, max: 30, sharedMax: 300 },
  login: { name: "login", windowMs: 15 * MINUTE, max: 8, sharedMax: 30 },
} satisfies Record<string, Rule>;

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 50_000;
const store = globalThis as typeof globalThis & { __rateBuckets?: Map<string, Bucket> };
const buckets = (store.__rateBuckets ??= new Map<string, Bucket>());

/** Counts one attempt and throws once the window is full. In memory: right for a single process. */
export function hit(rule: Rule, key: string, max = rule.max, now = Date.now()): void {
  const id = `${rule.name}:${key}`;
  let bucket = buckets.get(id);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) makeRoom(now);
    bucket = { count: 0, resetAt: now + rule.windowMs };
    // Re-inserted so the map stays in order of age.
    buckets.delete(id);
    buckets.set(id, bucket);
  }
  if (bucket.count >= max) {
    throw new Problem(429, "RATE_LIMITED", "Too many tries. Please wait a little and try again.", undefined, {
      "Retry-After": String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
    });
  }
  bucket.count++;
}

function makeRoom(now: number) {
  for (const [id, b] of buckets) if (b.resetAt <= now) buckets.delete(id);
  for (const id of buckets.keys()) {
    if (buckets.size < MAX_BUCKETS) break;
    buckets.delete(id);
  }
}

const SHARED = "everyone";

export function hitClient(rule: Rule, request: Request): void {
  const address = clientAddress(request);
  hit(rule, address ?? SHARED, address ? rule.max : rule.sharedMax);
}

export function clearClient(rule: Rule, request: Request): void {
  buckets.delete(`${rule.name}:${clientAddress(request) ?? SHARED}`);
}

export const resetRateLimits = () => buckets.clear();

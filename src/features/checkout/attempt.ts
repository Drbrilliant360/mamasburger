import type { CreateOrderInput } from "@/lib/types";
import { readStored, removeStored, writeStored } from "@/features/shared/storage";

const KEY = "bmb:attempt:v1";
const MAX_AGE_MS = 30 * 60_000;

interface Attempt {
  id: string;
  content: string;
  at: number;
}

let current: Attempt | null = null;

function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID is missing on plain http, such as a phone on the local network.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

/** Short fingerprint, so the details themselves are not stored. */
function fingerprint(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}-${text.length}`;
}

function stored(): Attempt | null {
  const value = readStored(KEY, "session") as Partial<Attempt> | null;
  return typeof value?.id === "string" && typeof value.content === "string" && typeof value.at === "number" ? (value as Attempt) : null;
}

/** The same order always gets the same key, even after a reload, so a retry can never order twice. */
export function attemptKey(order: CreateOrderInput): string {
  const content = fingerprint(JSON.stringify(order));
  const known = current ?? stored();
  if (known?.content === content && Date.now() - known.at < MAX_AGE_MS) return known.id;
  current = { id: uuid(), content, at: Date.now() };
  writeStored(KEY, current, "session");
  return current.id;
}

export function finishAttempt(): void {
  current = null;
  removeStored(KEY, "session");
}

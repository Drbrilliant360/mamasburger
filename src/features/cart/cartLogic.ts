import type { MenuItem, OrderLineInput, OrderType, PricedLine } from "@/lib/types";
import { MAX_QUANTITY, priceLine } from "@/lib/pricing";

export interface CartState {
  type: OrderType;
  lines: OrderLineInput[];
}

export const emptyCart: CartState = { type: "delivery", lines: [] };
export const NOTE_MAX = 200;

/** Two lines with the same key are the same thing and share one row. */
export const lineKey = (line: OrderLineInput) => JSON.stringify([line.itemId, [...line.optionIds].sort(), line.note ?? ""]);

export function tidyLine(line: OrderLineInput): OrderLineInput {
  const note = line.note?.trim().slice(0, NOTE_MAX);
  const { itemId, quantity, optionIds } = line;
  return note ? { itemId, quantity, optionIds, note } : { itemId, quantity, optionIds };
}

/** Adds a line, or replaces the one with `replaceKey`. Joins an identical line if there is one. */
export function putLine(lines: OrderLineInput[], input: OrderLineInput, replaceKey?: string): OrderLineInput[] {
  const line = tidyLine(input);
  const key = lineKey(line);
  const next: OrderLineInput[] = [];
  let placed = false;
  const at = lines.findIndex((l) => lineKey(l) === key && lineKey(l) !== replaceKey);
  const position = at >= 0 ? at : lines.findIndex((l) => lineKey(l) === replaceKey);
  lines.forEach((existing, index) => {
    if (index === position) {
      const quantity = at >= 0 ? existing.quantity + line.quantity : line.quantity;
      next.push({ ...line, quantity: Math.min(quantity, MAX_QUANTITY) });
      placed = true;
    } else if (lineKey(existing) !== replaceKey) {
      next.push(existing);
    }
  });
  if (!placed) next.push(line);
  return next;
}

function readLine(value: unknown): OrderLineInput | null {
  if (typeof value !== "object" || value === null) return null;
  const { itemId, quantity, optionIds, note } = value as Record<string, unknown>;
  if (typeof itemId !== "string" || typeof quantity !== "number" || !Array.isArray(optionIds)) return null;
  if (!optionIds.every((id): id is string => typeof id === "string")) return null;
  return tidyLine({ itemId, quantity, optionIds, note: typeof note === "string" ? note : undefined });
}

/** Turns whatever was in storage into a cart that is valid for this menu. */
export function parseCart(value: unknown, menu: readonly MenuItem[]): CartState {
  if (typeof value !== "object" || value === null) return emptyCart;
  const stored = value as { type?: unknown; lines?: unknown };
  const lines = (Array.isArray(stored.lines) ? stored.lines : [])
    .map(readLine)
    .filter((line) => line !== null)
    .filter((line) => priceLine(line, menu).ok)
    .reduce<OrderLineInput[]>((all, line) => putLine(all, line), []);
  return { type: stored.type === "takeaway" ? "takeaway" : "delivery", lines };
}

export interface CartRow {
  key: string;
  input: OrderLineInput;
  priced: PricedLine;
}

export const priceCart = (lines: readonly OrderLineInput[], menu: readonly MenuItem[]): CartRow[] =>
  lines.flatMap((input) => {
    const result = priceLine(input, menu);
    return result.ok ? [{ key: lineKey(input), input, priced: result.line }] : [];
  });

import type { MenuItem, OrderLineInput, PricedLine } from "./types";

export const MAX_QUANTITY = 20;

export type LineProblem = { ok: false; reason: "UNKNOWN_ITEM" | "UNKNOWN_OPTION" | "BAD_CHOICE" | "BAD_QUANTITY"; message: string };
export type LineResult = { ok: true; line: PricedLine } | LineProblem;

/** The only place a price is worked out. The browser uses it to display, the server to charge. */
export function priceLine(input: OrderLineInput, menu: readonly MenuItem[]): LineResult {
  const item = menu.find((m) => m.id === input.itemId);
  if (!item) return { ok: false, reason: "UNKNOWN_ITEM", message: "This item is no longer on the menu." };
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > MAX_QUANTITY) {
    return { ok: false, reason: "BAD_QUANTITY", message: `Choose between 1 and ${MAX_QUANTITY}.` };
  }

  const chosen = new Set(input.optionIds);
  const known = new Set(item.groups.flatMap((g) => g.options.map((o) => o.id)));
  if (chosen.size !== input.optionIds.length || input.optionIds.some((id) => !known.has(id))) {
    return { ok: false, reason: "UNKNOWN_OPTION", message: `An option for ${item.name} is no longer available.` };
  }

  const options: PricedLine["options"] = [];
  for (const group of item.groups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    if (picked.length < group.min || picked.length > group.max) {
      return { ok: false, reason: "BAD_CHOICE", message: `Choose ${group.name.toLowerCase()} for ${item.name}.` };
    }
    options.push(...picked);
  }

  const unitPrice = item.basePrice + options.reduce((sum, o) => sum + o.price, 0);
  return {
    ok: true,
    line: {
      itemId: item.id,
      name: item.name,
      quantity: input.quantity,
      options,
      note: input.note || undefined,
      unitPrice,
      lineTotal: unitPrice * input.quantity,
    },
  };
}

export const orderTotal = (lines: readonly PricedLine[]) => lines.reduce((sum, l) => sum + l.lineTotal, 0);

export const formatTsh = (amount: number) => `TSh ${amount.toLocaleString("en-US")}`;

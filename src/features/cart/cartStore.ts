import { useMemo, useSyncExternalStore } from "react";
import type { OrderLineInput, OrderType } from "@/lib/types";
import { orderTotal } from "@/lib/pricing";
import { getMenu, useLiveMenu } from "@/features/menu/menuStore";
import { readStored, writeStored } from "@/features/shared/storage";
import { emptyCart, lineKey, parseCart, priceCart, putLine, type CartState } from "./cartLogic";

/** Raise the version when the stored shape changes. Old carts are then ignored. */
const KEY = "bmb:cart:v1";

let state: CartState | null = null;
const listeners = new Set<() => void>();

const read = (): CartState => (state ??= parseCart(readStored(KEY), getMenu().items));

function write(next: CartState) {
  state = next;
  writeStored(KEY, next);
  listeners.forEach((l) => l());
}

function onStorage(event: StorageEvent) {
  // Another tab changed the cart (key is null when storage was cleared).
  if (event.key !== KEY && event.key !== null) return;
  state = null;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export const cart = {
  setType: (type: OrderType) => write({ ...read(), type }),
  put: (line: OrderLineInput, replaceKey?: string) => write({ ...read(), lines: putLine(read().lines, line, replaceKey) }),
  setQuantity: (key: string, quantity: number) =>
    write({ ...read(), lines: read().lines.map((l) => (lineKey(l) === key ? { ...l, quantity } : l)) }),
  /** Returns what is needed to undo. */
  remove(key: string): { line: OrderLineInput; index: number } | null {
    const { lines } = read();
    const index = lines.findIndex((l) => lineKey(l) === key);
    if (index < 0) return null;
    write({ ...read(), lines: lines.filter((_, i) => i !== index) });
    return { line: lines[index]!, index };
  },
  restore({ line, index }: { line: OrderLineInput; index: number }) {
    const { lines } = read();
    if (lines.some((l) => lineKey(l) === lineKey(line))) cart.put(line);
    else write({ ...read(), lines: [...lines.slice(0, index), line, ...lines.slice(index)] });
  },
  /** Empties the cart but keeps delivery or takeaway. */
  clear: () => write({ ...read(), lines: [] }),
};

const subscribeNothing = () => () => {};

export function useCart() {
  const { type, lines } = useSyncExternalStore(subscribe, read, () => emptyCart);
  const ready = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const menu = useLiveMenu();
  return useMemo(() => {
    const rows = priceCart(lines, menu.items);
    return {
      /** False while the server's HTML is being taken over, when the cart is not known yet. */
      ready,
      type,
      rows,
      count: rows.reduce((sum, r) => sum + r.input.quantity, 0),
      total: orderTotal(rows.map((r) => r.priced)),
      /** Lines the live menu no longer accepts. They are not counted or sent. */
      droppedCount: lines.length - rows.length,
      soldOutRows: rows.filter((r) => menu.soldOut.has(r.input.itemId)),
    };
  }, [ready, type, lines, menu]);
}

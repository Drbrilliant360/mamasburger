import { useSyncExternalStore } from "react";
import { readStored, removeStored, writeStored } from "@/features/shared/storage";

/** The order still on its way, so its page can be found again after closing it. Only the link and number are kept. */
const KEY = "bmb:last-order:v1";
const MAX_AGE_MS = 12 * 60 * 60_000;

export interface LastOrder {
  token: string;
  number: string;
  at: number;
}

const listeners = new Set<() => void>();
let known: LastOrder | null = null;

function read(): LastOrder | null {
  const value = readStored(KEY) as Partial<LastOrder> | null;
  if (typeof value?.token !== "string" || typeof value.number !== "string" || typeof value.at !== "number") known = null;
  else if (Date.now() - value.at > MAX_AGE_MS) known = null;
  else if (known?.token !== value.token || known.number !== value.number) known = value as LastOrder;
  return known;
}

const changed = () => listeners.forEach((l) => l());

export function rememberOrder(token: string, number: string, placedAt: string) {
  const at = Date.parse(placedAt) || Date.now();
  const now = read();
  // An older order opened again must not take the place of a newer one.
  if (now && now.at >= at) return;
  writeStored(KEY, { token, number, at });
  changed();
}

export function forgetOrder(token: string) {
  if (read()?.token !== token) return;
  removeStored(KEY);
  changed();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const useLastOrder = () => useSyncExternalStore(subscribe, read, () => null);

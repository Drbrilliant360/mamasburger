import { useSyncExternalStore } from "react";
import { menuItems } from "@/data/menu";
import type { MenuItem, MenuResponse, OpenStatus } from "@/lib/types";
import { api } from "@/features/shared/api";

/** The menu built into the page shows at once; live sold-out and opening state replace it when they arrive. */
export interface LiveMenu {
  items: readonly MenuItem[];
  soldOut: ReadonlySet<string>;
  status: OpenStatus | null;
}

const initial: LiveMenu = { items: menuItems, soldOut: new Set(), status: null };
let current = initial;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const getMenu = () => current;
export const useLiveMenu = () => useSyncExternalStore(subscribe, getMenu, () => initial);

export async function refreshMenu(): Promise<boolean> {
  const result = await api<MenuResponse>("/api/menu");
  if (!result.ok) return false;
  current = {
    items: result.data.items,
    soldOut: new Set(result.data.items.filter((i) => i.soldOut).map((i) => i.id)),
    status: result.data.status,
  };
  listeners.forEach((l) => l());
  return true;
}

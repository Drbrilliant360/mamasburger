import { useSyncExternalStore } from "react";
import { menuItems } from "@/data/menu";
import type { MenuItem, MenuResponse, OpenStatus } from "@/lib/types";
import { api } from "@/features/shared/api";

/** The menu built into the page shows at once; live sold-out and opening state replace it when they arrive. */
export interface LiveMenu {
  items: readonly MenuItem[];
  soldOut: ReadonlySet<string>;
  status: OpenStatus | null;
  /** The last check for sold-out items and opening hours did not work. */
  failed: boolean;
}

const initial: LiveMenu = { items: menuItems, soldOut: new Set(), status: null, failed: false };
let current = initial;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const getMenu = () => current;
export const useLiveMenu = () => useSyncExternalStore(subscribe, getMenu, () => initial);

function publish(next: LiveMenu) {
  current = next;
  listeners.forEach((l) => l());
}

export async function refreshMenu(): Promise<boolean> {
  const result = await api<MenuResponse>("/api/menu");
  if (!result.ok) {
    if (!current.failed) publish({ ...current, failed: true });
    return false;
  }
  publish({
    items: result.data.items,
    soldOut: new Set(result.data.items.filter((i) => i.soldOut).map((i) => i.id)),
    status: result.data.status,
    failed: false,
  });
  return true;
}

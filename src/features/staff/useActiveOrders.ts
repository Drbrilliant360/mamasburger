import { useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { api } from "@/features/shared/api";
import { usePoll } from "@/features/shared/usePoll";
import { statusLabel } from "@/features/shared/text";
import type { OrderStatus, StaffOrder } from "@/lib/types";

export function useActiveOrders(options: {
  enabled: boolean;
  onLoggedIn: () => void;
  onLoggedOut: () => void;
  onNewOrders: () => void;
}) {
  const [orders, setOrders] = useState<StaffOrder[] | null>(null);
  const [offline, setOffline] = useState(false);
  const seen = useRef<Set<number> | null>(null);
  /** Goes up with every change, so an older list cannot undo it on screen. */
  const version = useRef(0);

  const load = async () => {
    const started = version.current;
    const result = await api<{ orders: StaffOrder[] }>("/api/staff/orders?view=active");
    if (!result.ok) {
      if (result.code === "UNAUTHORIZED") {
        setOrders(null);
        seen.current = null;
        options.onLoggedOut();
      } else {
        setOffline(true);
      }
      return;
    }
    options.onLoggedIn();
    setOffline(false);
    if (started !== version.current) return;

    const list = result.data.orders;
    if (seen.current && list.some((o) => o.status === "placed" && !seen.current!.has(o.id))) options.onNewOrders();
    seen.current = new Set([...(seen.current ?? []), ...list.map((o) => o.id)]);
    setOrders(list);
  };

  // Keeps going in the background: that is when the sound matters most.
  usePoll(load, 8_000, { enabled: options.enabled, pauseWhenHidden: false });

  const setStatus = async (id: number, status: OrderStatus): Promise<string | null> => {
    const result = await api<StaffOrder>(`/api/staff/orders/${id}`, { method: "PATCH", body: { status } });
    version.current += 1;
    if (result.ok) {
      const over = result.data.status === "completed" || result.data.status === "cancelled";
      setOrders((list) => list?.flatMap((o) => (o.id !== id ? [o] : over ? [] : [result.data])) ?? null);
      toast(`Order ${result.data.number}: ${statusLabel(result.data.status, result.data.type).toLowerCase()}.`);
      return null;
    }
    if (result.code === "UNAUTHORIZED") {
      options.onLoggedOut();
      return null;
    }
    // Someone else, or the customer, changed the order first: show how it is now.
    if (result.code === "NOT_ALLOWED" || result.code === "NOT_FOUND") await load();
    return result.message;
  };

  return { orders, offline, setStatus };
}

export type ActiveOrders = ReturnType<typeof useActiveOrders>;

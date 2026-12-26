"use client";

import { useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/features/shared/api";
import { usePoll } from "@/features/shared/usePoll";
import type { StaffOrder } from "@/lib/types";
import { OrderCard } from "./OrderCard";
import { OrdersSkeleton } from "./StaffSkeleton";
import styles from "./Staff.module.css";

export function DoneOrders({ onLoggedOut }: { onLoggedOut: () => void }) {
  const [orders, setOrders] = useState<StaffOrder[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  usePoll(async () => {
    const result = await api<{ orders: StaffOrder[] }>("/api/staff/orders?view=done");
    if (result.ok) {
      setOrders(result.data.orders);
      setProblem(null);
    } else if (result.code === "UNAUTHORIZED") onLoggedOut();
    else setProblem("Finished orders can't be loaded right now. Trying again…");
  }, 30_000);

  return (
    <>
      {problem && <Notice tone="error">{problem}</Notice>}
      {orders === null ? (
        !problem && <OrdersSkeleton />
      ) : orders.length === 0 ? (
        <p>No finished orders yet.</p>
      ) : (
        <ul className={styles.board}>
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </ul>
      )}
    </>
  );
}

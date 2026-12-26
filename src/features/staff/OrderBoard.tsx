import { Notice } from "@/components/ui/Notice";
import { useSlideOnChange } from "@/components/ui/useSlideOnChange";
import { OrderCard } from "./OrderCard";
import { OrdersSkeleton } from "./StaffSkeleton";
import type { ActiveOrders } from "./useActiveOrders";
import styles from "./Staff.module.css";

export function OrderBoard({ board }: { board: ActiveOrders }) {
  const { orders, offline } = board;
  const list = useSlideOnChange<HTMLUListElement>((orders ?? []).map((order) => order.id));
  return (
    <>
      {offline && <Notice tone="error">Connection lost. New orders will not show until it is back. Trying again…</Notice>}
      {orders === null ? (
        !offline && <OrdersSkeleton />
      ) : orders.length === 0 ? (
        <p>No orders right now. New ones appear here by themselves.</p>
      ) : (
        <ul ref={list} className={styles.board}>
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} setStatus={board.setStatus} />
          ))}
        </ul>
      )}
    </>
  );
}

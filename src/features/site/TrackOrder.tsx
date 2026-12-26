"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useLastOrder } from "@/features/order/lastOrder";
import styles from "./TrackOrder.module.css";

/** The way back to an order that is still on its way. */
export function TrackOrder() {
  const order = useLastOrder();
  const path = usePathname();
  if (!order || path.startsWith("/order/")) return null;
  return (
    <Link href={`/order/${encodeURIComponent(order.token)}`} className={styles.track}>
      <span className={styles.inner}>
        <span>Order {order.number}</span>
        <strong>
          Track your order <Icon name="arrow" size={20} />
        </strong>
      </span>
    </Link>
  );
}

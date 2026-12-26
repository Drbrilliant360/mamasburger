"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { business } from "@/data/business";
import { LineDetails } from "@/features/cart/LineDetails";
import { whatsappLink, whatsappNumber } from "@/features/shared/contact";
import { statusLabel, totalLabel } from "@/features/shared/text";
import { formatTsh } from "@/lib/pricing";
import type { OrderStatus, StaffOrder } from "@/lib/types";
import type { ActiveOrders } from "./useActiveOrders";
import styles from "./Staff.module.css";

function nextStep({ status, type }: StaffOrder): { status: OrderStatus; label: string } | null {
  switch (status) {
    case "placed":
      return { status: "preparing", label: "Start preparing" };
    case "preparing":
      return { status: "ready", label: "Mark as ready" };
    case "ready":
      return type === "delivery"
        ? { status: "out_for_delivery", label: "Out for delivery" }
        : { status: "completed", label: "Collected and paid" };
    case "out_for_delivery":
      return { status: "completed", label: "Delivered and paid" };
    default:
      return null;
  }
}

const time = new Intl.DateTimeFormat("en-US", { timeZone: business.timeZone, hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-GB", { timeZone: business.timeZone, day: "numeric", month: "short" });

function placedAt(iso: string): string {
  const date = new Date(iso);
  const today = day.format(date) === day.format(new Date());
  return today ? time.format(date) : `${day.format(date)}, ${time.format(date)}`;
}

/** Without `setStatus` the card is read-only. */
export function OrderCard({ order, setStatus }: { order: StaffOrder; setStatus?: ActiveOrders["setStatus"] }) {
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [asking, setAsking] = useState<"cancel" | "finish" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const next = nextStep(order);
  const finishing = asking === "finish" && next?.status === "completed";

  const move = async (status: OrderStatus) => {
    if (!setStatus || busy) return;
    setBusy(status);
    setProblem(null);
    setProblem(await setStatus(order.id, status));
    setBusy(null);
    setAsking(null);
  };

  return (
    <li className={styles.card} data-status={order.status}>
      <div className={styles.cardHead}>
        <h2>{order.number}</h2>
        <time dateTime={order.createdAt}>{placedAt(order.createdAt)}</time>
      </div>
      <p className={styles.badges}>
        <Badge tone={order.status === "placed" ? "lemon" : "sage"}>{order.status === "placed" ? "New" : statusLabel(order.status, order.type)}</Badge>
        <Badge tone="outline">{order.type === "delivery" ? "Delivery" : "Takeaway"}</Badge>
      </p>

      <ul className={styles.lines}>
        {order.lines.map((line, index) => (
          <li key={index}>
            <LineDetails line={line} showQuantity />
          </li>
        ))}
      </ul>
      {order.note && <p className={styles.note}>Note: {order.note}</p>}
      <p className={styles.total}>
        <span>{totalLabel(order.type)}, cash</span>
        <strong>{formatTsh(order.total)}</strong>
      </p>

      <div className={styles.customer}>
        <p>
          <strong>{order.name}</strong>
        </p>
        {order.type === "delivery" && (
          <p>
            {order.area}
            {order.addressDetails && (
              <>
                <br />
                {order.addressDetails}
              </>
            )}
          </p>
        )}
        <div className={styles.links}>
          <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`}>
            <Icon name="phone" size={20} /> {order.phone}
          </a>
          <a
            href={whatsappLink(whatsappNumber(order.phone), `Hello ${order.name}, this is ${business.name} about your order ${order.number}.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={20} /> WhatsApp
          </a>
        </div>
      </div>

      {problem && <Notice tone="error">{problem}</Notice>}

      {setStatus && next && (
        <div className={styles.moves}>
          {finishing ? (
            <>
              <p>
                Order {order.number}: food handed over and {order.type === "delivery" ? "cash" : formatTsh(order.total)} received? This can&apos;t be undone.
              </p>
              <Button variant="outline" onClick={() => setAsking(null)} disabled={busy !== null} autoFocus>
                Not yet
              </Button>
              <Button variant="primary" onClick={() => move("completed")} loading={busy === "completed"}>
                Yes, finished
              </Button>
            </>
          ) : asking === "cancel" ? (
            <>
              <p>Cancel order {order.number}? This can&apos;t be undone.</p>
              <Button variant="outline" onClick={() => setAsking(null)} disabled={busy !== null} autoFocus>
                Keep order
              </Button>
              <Button variant="outline" onClick={() => move("cancelled")} loading={busy === "cancelled"}>
                Yes, cancel
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" onClick={() => (next.status === "completed" ? setAsking("finish") : move(next.status))} loading={busy === next.status}>
                {next.label}
              </Button>
              <Button variant="text" onClick={() => setAsking("cancel")} disabled={busy !== null}>
                Cancel
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/ui/BackLink";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { toast } from "@/components/ui/toast";
import { business } from "@/data/business";
import { LineDetails } from "@/features/cart/LineDetails";
import { api } from "@/features/shared/api";
import { restaurantWhatsapp } from "@/features/shared/contact";
import { totalLabel } from "@/features/shared/text";
import { usePoll } from "@/features/shared/usePoll";
import { formatTsh } from "@/lib/pricing";
import type { PublicOrder } from "@/lib/types";
import { forgetOrder, rememberOrder } from "./lastOrder";
import { OrderSkeleton } from "./OrderSkeleton";
import { StatusSteps, statusMessage } from "./StatusSteps";
import styles from "./OrderPage.module.css";

const finished = (order: PublicOrder) => order.status === "completed" || order.status === "cancelled";

export function OrderPage({ token }: { token: string }) {
  const path = `/api/orders/${encodeURIComponent(token)}`;
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [missing, setMissing] = useState(false);
  const [stale, setStale] = useState(false);
  const [retrying, setRetrying] = useState(false);
  /** Goes up with every cancel, so an older poll answer cannot undo what is on screen. */
  const version = useRef(0);

  const load = async () => {
    const started = version.current;
    const result = await api<PublicOrder>(path);
    if (started !== version.current) return;
    if (result.ok) {
      setOrder(result.data);
      setStale(false);
    } else if (result.code === "NOT_FOUND") {
      setMissing(true);
    } else {
      setStale(true);
    }
  };

  usePoll(load, 10_000, { enabled: !missing && !(order && finished(order)) });

  useEffect(() => {
    if (missing || (order && finished(order))) forgetOrder(token);
    else if (order) rememberOrder(token, order.number, order.createdAt);
  }, [missing, order, token]);

  if (missing) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>We can&apos;t find this order</h1>
        <p>Check that you opened the full link. If you ordered with us, call {business.phoneDisplay} and we will help.</p>
        <div className={styles.contact}>
          <ButtonLink variant="outline" href={`tel:${business.phone}`}>
            <Icon name="phone" size={20} /> Call us
          </ButtonLink>
          <ButtonLink href="/" variant="outline">
            See the menu
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!order && !stale) return <OrderSkeleton />;

  if (!order) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Your order</h1>
        <Notice tone="error">We can&apos;t load your order right now. Check your internet connection. We keep trying.</Notice>
        <div className={styles.contact}>
          <Button
            variant="primary"
            loading={retrying}
            onClick={async () => {
              setRetrying(true);
              await load();
              setRetrying(false);
            }}
          >
            Try again
          </Button>
          <ButtonLink variant="outline" href={`tel:${business.phone}`}>
            <Icon name="phone" size={20} /> Call us
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div>
        <BackLink href="/">Back to menu</BackLink>
        <h1 className={styles.title}>Order {order.number}</h1>
      </div>

      {stale && <Notice tone="error">We can&apos;t check for updates right now. This may be out of date. We keep trying.</Notice>}

      <div className={styles.layout}>
        <section className={styles.status} aria-label="Order status">
          <p className={styles.message} role="status">
            <span key={order.status} className={`appear ${styles.words}`}>
              {statusMessage(order)}
            </span>
          </p>
          {order.status !== "cancelled" && <StatusSteps status={order.status} type={order.type} />}
          {order.status === "placed" && order.type === "delivery" && <p>{business.deliveryFeeText}</p>}
          {order.type === "takeaway" && !finished(order) && <p>Collect from {business.address}.</p>}
          {finished(order) && (
            <ButtonLink href="/" variant="outline">
              Order again
            </ButtonLink>
          )}
        </section>

        <div className={styles.side}>
          <section>
            <h2>Your items</h2>
            <ul className={styles.lines}>
              {order.lines.map((line, index) => (
                <li key={index}>
                  <LineDetails line={line} showQuantity />
                </li>
              ))}
            </ul>
            <p className={styles.total}>
              <span>{totalLabel(order.type)}</span>
              <strong>{formatTsh(order.total)}</strong>
            </p>
            {!finished(order) && <p>Pay with cash {order.type === "delivery" ? "when your food arrives" : "when you collect"}.</p>}
          </section>

          <section>
            <h2>Need help?</h2>
            <div className={styles.contact}>
              <ButtonLink variant="outline" href={`tel:${business.phone}`}>
                <Icon name="phone" size={20} /> Call us
              </ButtonLink>
              <ButtonLink
                variant="outline"
                href={restaurantWhatsapp(`Hi Big Mamma's Burger, I have a question about order ${order.number}.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" size={20} /> WhatsApp
              </ButtonLink>
            </div>
            {order.canCancel && (
              <CancelOrder
                path={path}
                onAnswer={(next) => {
                  version.current += 1;
                  setOrder(next);
                }}
                onTooLate={() => void load()}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function CancelOrder(props: { path: string; onAnswer: (order: PublicOrder) => void; onTooLate: () => void }) {
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const cancel = async () => {
    if (sending) return;
    setSending(true);
    setProblem(null);
    const result = await api<PublicOrder>(`${props.path}/cancel`, { method: "POST" });
    setSending(false);
    if (result.ok) {
      toast("Your order is cancelled.");
      props.onAnswer(result.data);
      return;
    }
    setProblem(result.message);
    if (result.code === "NOT_ALLOWED") props.onTooLate();
  };

  return (
    <div className={styles.cancel}>
      {asking ? (
        <div role="group" aria-label="Cancel this order?">
          <p>Cancel this order? This can&apos;t be undone.</p>
          <div className={styles.contact}>
            <Button variant="outline" onClick={() => setAsking(false)} disabled={sending} autoFocus>
              Keep my order
            </Button>
            <Button variant="outline" onClick={cancel} loading={sending}>
              Yes, cancel it
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="text" onClick={() => setAsking(true)}>
          Cancel order
        </Button>
      )}
      {problem && <Notice tone="error">{problem}</Notice>}
    </div>
  );
}

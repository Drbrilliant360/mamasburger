"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { LinkPending } from "@/components/ui/LinkPending";
import { business } from "@/data/business";
import { useCart } from "@/features/cart/cartStore";
import { OPEN_ORDER } from "@/features/cart/openOrder";
import { useLastOrder } from "@/features/order/lastOrder";
import { formatTsh } from "@/lib/pricing";
import { questionLink } from "./ContactButtons";
import styles from "./BottomBar.module.css";

/** Phones only: the main places, in reach of the thumb. Checkout has its own bar with "Place order" instead. */
export function BottomBar() {
  const path = usePathname();
  const last = useLastOrder();
  const { count, total } = useCart();
  if (path === "/checkout") return null;

  const onMenu = path === "/";
  const filled = count > 0;
  const order = (
    <>
      <Icon name="bag" size={24} />
      {filled ? (
        <span className={styles.sum}>
          <span>
            View order ·{" "}
            <span key={count} className={styles.count}>
              {count}
            </span>
            <span className="visually-hidden"> {count === 1 ? "item" : "items"}</span>
          </span>{" "}
          <strong>{formatTsh(total)}</strong>
        </span>
      ) : (
        <span>My order</span>
      )}
    </>
  );

  return (
    <nav className={styles.bar} aria-label="Quick links" data-filled={filled || undefined}>
      <Link
        href="/"
        aria-current={onMenu ? "page" : undefined}
        onClick={(event) => {
          const first = document.getElementById("menu");
          if (!onMenu || !first || event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          first.scrollIntoView();
        }}
      >
        <Icon name="menu" size={24} />
        <span>Menu</span>
        <LinkPending />
      </Link>
      <a href={`tel:${business.phone}`} aria-label={`Call ${business.phoneDisplay}`}>
        <Icon name="phone" size={24} />
        <span>Call</span>
      </a>
      <a href={questionLink(last)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us">
        <Icon name="whatsapp" size={24} />
        <span>WhatsApp</span>
      </a>
      {!filled && last && !path.startsWith("/order/") ? (
        <Link href={`/order/${encodeURIComponent(last.token)}`} aria-label={`Track order ${last.number}`}>
          <Icon name="clock" size={24} />
          <span>Track</span>
          <LinkPending />
        </Link>
      ) : onMenu ? (
        <button type="button" className={styles.order} aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event(OPEN_ORDER))}>
          {order}
        </button>
      ) : (
        <Link href="/#order" className={styles.order}>
          {order}
          <LinkPending />
        </Link>
      )}
    </nav>
  );
}

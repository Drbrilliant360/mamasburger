"use client";

import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { business } from "@/data/business";
import { useLastOrder } from "@/features/order/lastOrder";
import { restaurantWhatsapp } from "@/features/shared/contact";
import styles from "./ContactButtons.module.css";

/** Always one tap from the restaurant. On the left, because the Add buttons are on the right. */
export function ContactButtons() {
  const order = useLastOrder();
  const checkout = usePathname() === "/checkout";
  const message = order
    ? `Hi Big Mamma's Burger, I have a question about order ${order.number}.`
    : "Hi Big Mamma's Burger, I have a question about delivery.";
  return (
    <nav className={styles.contact} aria-label="Contact us" data-checkout={checkout || undefined}>
      <a className={styles.call} href={`tel:${business.phone}`} aria-label={`Call ${business.phoneDisplay}`} title="Call us">
        <Icon name="phone" size={26} />
      </a>
      <a className={styles.whatsapp} href={restaurantWhatsapp(message)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us" title="WhatsApp us">
        <Icon name="whatsapp" size={28} />
      </a>
    </nav>
  );
}

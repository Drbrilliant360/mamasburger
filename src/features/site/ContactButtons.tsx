"use client";

import { Icon } from "@/components/ui/Icon";
import { business } from "@/data/business";
import { useLastOrder } from "@/features/order/lastOrder";
import { restaurantWhatsapp } from "@/features/shared/contact";
import styles from "./ContactButtons.module.css";

/** Always one tap from the restaurant. Sits in the category bar, which stays in view, so it never covers food or prices. */
export function ContactButtons() {
  const order = useLastOrder();
  const message = order
    ? `Hi Big Mamma's Burger, I have a question about order ${order.number}.`
    : "Hi Big Mamma's Burger, I have a question about delivery.";
  return (
    <div className={styles.contact} role="group" aria-label="Contact us">
      <a className={styles.call} href={`tel:${business.phone}`} aria-label={`Call ${business.phoneDisplay}`} title="Call us">
        <Icon name="phone" size={22} />
      </a>
      <a className={styles.whatsapp} href={restaurantWhatsapp(message)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us" title="WhatsApp us">
        <Icon name="whatsapp" size={24} />
      </a>
    </div>
  );
}

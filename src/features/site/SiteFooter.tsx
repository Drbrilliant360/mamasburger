import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { business } from "@/data/business";
import { hoursRows, restaurantWhatsapp } from "@/features/shared/contact";
import { ContactButtons } from "./ContactButtons";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Link href="/" className={styles.home}>
          <Logo size={96} />
        </Link>

        <div>
          <h2 className={styles.heading}>Opening hours</h2>
          <dl className={styles.hours}>
            {hoursRows().map((row) => (
              <div key={row.days}>
                <dt>{row.days}</dt>
                <dd>{row.time}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className={styles.heading}>Find us</h2>
          <address className={styles.contact}>
            <p>
              <Icon name="pin" size={20} />
              {business.address}
            </p>
            <a href={`tel:${business.phone}`}>
              <Icon name="phone" size={20} />
              {business.phoneDisplay}
            </a>
            <a href={restaurantWhatsapp("Hi Big Mamma's Burger, I have a question.")} target="_blank" rel="noopener noreferrer">
              <Icon name="whatsapp" size={20} />
              WhatsApp
            </a>
            <a href={business.instagram} target="_blank" rel="noopener noreferrer">
              <Icon name="instagram" size={20} />
              Instagram
            </a>
          </address>
        </div>
      </div>
      <p className={styles.small}>Photos are for illustration. Your order follows the menu description.</p>
      <ContactButtons />
    </footer>
  );
}

import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import styles from "./MealBand.module.css";

/** Closes the menu with a way back up to the sides. */
export function MealBand() {
  return (
    <section className={styles.band} aria-labelledby="meal-title">
      <Image src="/images/bg-fries.webp" alt="" fill sizes="100vw" />
      <div className={styles.words}>
        <h2 id="meal-title">Make it a meal</h2>
        <p>Add wings or fries to your burger.</p>
        <ButtonLink href="#starters" variant="primary" size="lg">
          See wings &amp; fries <Icon name="arrow" />
        </ButtonLink>
      </div>
    </section>
  );
}

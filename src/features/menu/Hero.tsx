import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Tilt } from "@/components/ui/Tilt";
import { categories } from "@/data/menu";
import styles from "./Hero.module.css";

/** Dark in both light and dark mode, so the burger glows. */
export function Hero() {
  return (
    <div className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.words}>
          <h1 className={styles.title}>
            <Tilt dir="up" className={styles.hungry}>
              Hungry?
            </Tilt>{" "}
            <span className={styles.rest}>Big Mamma&apos;s got you.</span>
          </h1>
          <p className={styles.line}>Burgers, wings and shakes</p>
          <div className={styles.action}>
            <ButtonLink href={`#${categories[0]!.id}`} variant="primary" size="lg">
              Order now <Icon name="arrow" />
            </ButtonLink>
          </div>
        </div>
        <div className={styles.stage} aria-hidden="true">
          <span className={styles.steam} />
          <span className={styles.steam} />
          <span className={styles.steam} />
          <span className={styles.shadow} />
          <div className={styles.drop}>
            <Image
              className={styles.burger}
              src="/images/hero-burger.webp"
              alt=""
              width={843}
              height={656}
              sizes="(min-width: 900px) 580px, (min-width: 640px) 46vw, 330px"
              preload
              fetchPriority="high"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

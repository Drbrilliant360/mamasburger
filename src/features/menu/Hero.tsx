import { Tilt } from "@/components/ui/Tilt";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <div className={styles.hero}>
      <picture>
        <source media="(min-width: 480px)" srcSet="/images/hero.webp" width={1440} height={855} />
        <img className={styles.photo} src="/images/hero-mobile.webp" alt="" width={790} height={1275} fetchPriority="high" />
      </picture>
      <div className={styles.text}>
        <div className={styles.words}>
          <h1 className={styles.title}>
            <Tilt dir="up">Hungry?</Tilt>
          </h1>
          <p className={styles.line}>Burgers, wings and shakes</p>
        </div>
      </div>
    </div>
  );
}

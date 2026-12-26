import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { Tilt } from "@/components/ui/Tilt";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className={styles.page}>
      <Logo size={96} />
      <div className={styles.plate}>
        <Image src="/images/plate.webp" alt="" width={720} height={720} sizes="280px" preload />
        <p className={styles.slogan}>
          <Tilt>Not here!</Tilt>
        </p>
      </div>
      <h1>We can&apos;t find that page</h1>
      <p>The link may be old or mistyped. The food is still on the menu.</p>
      <ButtonLink href="/" variant="primary" size="lg">
        See the menu <Icon name="arrow" />
      </ButtonLink>
    </main>
  );
}

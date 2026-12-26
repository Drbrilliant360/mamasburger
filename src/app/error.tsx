"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { business } from "@/data/business";
import styles from "./not-found.module.css";

/** Shown when a page breaks. What is in the order is kept on the phone, so say so. */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className={styles.page}>
      <Logo size={148} />
      <h1>Something went wrong</h1>
      <p role="alert">This page stopped working. Anything you added to your order is still saved. Try again, or call us to order.</p>
      <Button variant="primary" size="lg" onClick={reset}>
        Try again
      </Button>
      <ButtonLink variant="outline" href={`tel:${business.phone}`}>
        Call {business.phoneDisplay}
      </ButtonLink>
    </main>
  );
}

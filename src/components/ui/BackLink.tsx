import Link from "next/link";
import { Icon } from "./Icon";
import styles from "./BackLink.module.css";

/** Sits above the page title, always in the same place. */
export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={styles.back}>
      <Icon name="arrow" size={20} />
      {children}
    </Link>
  );
}

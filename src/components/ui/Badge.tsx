import type { ComponentProps } from "react";
import { cx } from "./cx";
import styles from "./Badge.module.css";

export function Badge({ tone = "lemon", className, ...rest }: { tone?: "lemon" | "sage" | "outline" } & ComponentProps<"span">) {
  return <span {...rest} className={cx(styles.badge, styles[tone], className)} />;
}

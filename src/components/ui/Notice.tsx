import type { ComponentProps } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import styles from "./Notice.module.css";

export function Notice({
  tone = "info",
  className,
  children,
  ...rest
}: { tone?: "info" | "error" | "success" } & ComponentProps<"div">) {
  return (
    <div role={tone === "error" ? "alert" : "status"} {...rest} className={cx(styles.notice, styles[tone], className)}>
      <Icon name={tone === "success" ? "check" : "alert"} size={22} />
      <div className={styles.body}>{children}</div>
    </div>
  );
}

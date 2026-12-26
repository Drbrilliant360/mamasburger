import type { ComponentProps } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import styles from "./Notice.module.css";

const icons = { info: "info", error: "alert", success: "check" } as const;

export function Notice({
  tone = "info",
  className,
  children,
  ...rest
}: { tone?: "info" | "error" | "success" } & ComponentProps<"div">) {
  return (
    <div role={tone === "error" ? "alert" : "status"} {...rest} className={cx("appear", styles.notice, styles[tone], className)}>
      <Icon name={icons[tone]} size={22} />
      <div className={styles.body}>{children}</div>
    </div>
  );
}

import type { ElementType, ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Tilt.module.css";

interface TiltProps {
  children: ReactNode;
  dir?: "up" | "down";
  as?: ElementType;
  className?: string;
}

/** One to three words. Never prices, buttons or form labels. */
export function Tilt({ children, dir = "up", as: Tag = "span", className }: TiltProps) {
  return <Tag className={cx(styles.tilt, styles[dir], className)}>{children}</Tag>;
}

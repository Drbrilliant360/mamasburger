import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Skeleton.module.css";

/** Announces the wait once, and hides the grey shapes from screen readers. */
export function Loading({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <span className="visually-hidden" role="status">
        {label}
      </span>
      <div aria-hidden="true" className={styles.shapes}>
        {children}
      </div>
    </div>
  );
}

/** A grey shape the size of what is coming. */
export function Bone({ width = "100%", height = "1.25rem", className }: { width?: string; height?: string; className?: string }) {
  return <span className={cx(styles.bone, className)} style={{ width, height }} />;
}

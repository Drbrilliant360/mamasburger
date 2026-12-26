"use client";

import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";
import styles from "./OptionRow.module.css";

export interface OptionRowProps extends Omit<ComponentProps<"input">, "type" | "onChange" | "checked" | "name"> {
  type: "radio" | "checkbox";
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  detail?: ReactNode;
}

/** Wrap a set of these in a <fieldset> with a <legend>. */
export function OptionRow({ type, checked, onChange, label, detail, disabled, className, ...rest }: OptionRowProps) {
  return (
    <label className={cx(styles.row, disabled && styles.disabled, className)}>
      <input
        {...rest}
        type={type}
        className={styles.input}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.label}>{label}</span>
      {detail != null && <span className={styles.detail}>{detail}</span>}
    </label>
  );
}

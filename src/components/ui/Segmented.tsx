"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import styles from "./Segmented.module.css";

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}

/** Native radios, so arrow keys and screen readers work as expected. The label is read out, not shown. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);

  return (
    <fieldset
      className={styles.group}
      style={{ "--count": options.length, "--index": Math.max(index, 0) } as CSSProperties}
    >
      <legend className="visually-hidden">{label}</legend>
      {index >= 0 && <span className={styles.marker} aria-hidden="true" />}
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

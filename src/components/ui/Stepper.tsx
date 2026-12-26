"use client";

import { Icon } from "./Icon";
import styles from "./Stepper.module.css";

export interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  label: string;
}

export function Stepper({ value, min = 1, max = 99, onChange, label }: StepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  // aria-disabled, not disabled: focus must not vanish when the limit is reached.
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <button type="button" aria-label="One less" aria-disabled={atMin} onClick={() => !atMin && onChange(value - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <output className={styles.value} aria-live="polite">
        {value}
      </output>
      <button type="button" aria-label="One more" aria-disabled={atMax} onClick={() => !atMax && onChange(value + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

"use client";

import { Icon } from "@/components/ui/Icon";
import { setTheme, useTheme } from "./theme";
import styles from "./ThemeToggle.module.css";

export function ThemeToggle() {
  const dark = useTheme() === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className={styles.toggle} aria-label={label} title={label} onClick={() => setTheme(dark ? "light" : "dark")}>
      <Icon name={dark ? "sun" : "moon"} size={22} />
    </button>
  );
}

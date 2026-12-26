import { useSyncExternalStore } from "react";
import { readStored, writeStored } from "@/features/shared/storage";
import { KEY, pageColor, type Theme } from "./themeScript";

const listeners = new Set<() => void>();
const current = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", pageColor[theme]);
  listeners.forEach((l) => l());
}

export function setTheme(theme: Theme) {
  writeStored(KEY, theme);
  apply(theme);
}

function subscribe(listener: () => void) {
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  // Another tab was switched, or the device setting changed.
  const update = () => {
    const saved = readStored(KEY);
    const next: Theme = saved === "light" || saved === "dark" ? saved : system.matches ? "dark" : "light";
    if (next !== current()) apply(next);
  };
  listeners.add(listener);
  window.addEventListener("storage", update);
  system.addEventListener("change", update);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", update);
    system.removeEventListener("change", update);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, current, () => "light" as const);

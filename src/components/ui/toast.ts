export type ToastTone = "success" | "error" | "info";
export interface ToastMessage {
  id: number;
  tone: ToastTone;
  text: string;
}

let current: ToastMessage | null = null;
let id = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: ToastMessage | null) {
  current = next;
  listeners.forEach((l) => l());
}

/** One short message at a time; a new one takes the place of the last. Works from any page. */
export function toast(text: string, tone: ToastTone = "success") {
  clearTimeout(timer);
  set({ id: ++id, tone, text });
  // Longer to read, and problems stay longest.
  timer = setTimeout(() => set(null), tone === "error" ? 7000 : Math.max(2800, text.length * 70));
}

export const toastStore = {
  get: () => current,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

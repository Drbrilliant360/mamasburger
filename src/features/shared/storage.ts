/** Browser storage that never throws: it can be blocked, full or hold something unexpected. */
function area(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readStored(key: string, kind: "local" | "session" = "local"): unknown {
  try {
    const raw = area(kind)?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: unknown, kind: "local" | "session" = "local"): void {
  try {
    area(kind)?.setItem(key, JSON.stringify(value));
  } catch {
    /* The page keeps working from memory. */
  }
}

export function removeStored(key: string, kind: "local" | "session" = "local"): void {
  try {
    area(kind)?.removeItem(key);
  } catch {
    /* Nothing to remove. */
  }
}

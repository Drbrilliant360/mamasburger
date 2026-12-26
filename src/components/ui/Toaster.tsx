"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { toastStore, type ToastMessage } from "./toast";
import styles from "./Toaster.module.css";

const icons = { success: "check", error: "alert", info: "info" } as const;

/** Shows messages from toast(). A popover, so an open sheet cannot cover it. Taps go through it. */
export function Toaster() {
  const message = useSyncExternalStore(toastStore.subscribe, toastStore.get, () => null);
  // Keeps the last words while it fades away.
  const [last, setLast] = useState<ToastMessage | null>(null);
  if (message && message !== last) setLast(message);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (!element?.showPopover || !message) return;
    // Opening it again puts it above anything opened since.
    if (element.matches(":popover-open")) element.hidePopover();
    element.showPopover();
  }, [message]);

  return (
    <div ref={box} popover="manual" className={styles.toaster}>
      <div className={styles.toast} data-shown={message ? "" : undefined} data-tone={last?.tone}>
        {last && <Icon name={icons[last.tone]} size={20} />}
        <span key={last?.id} className="appear">
          {last?.text}
        </span>
      </div>
      <p className="visually-hidden" role="status">
        {message?.text}
      </p>
    </div>
  );
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Notice } from "@/components/ui/Notice";
import { toast } from "@/components/ui/toast";
import styles from "./OfflineNotice.module.css";

const subscribe = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

  // The banner may be scrolled out of sight, so say it at the bottom of the screen too.
  useEffect(() => {
    const lost = () => toast("You are offline. Your order is saved.", "error");
    const back = () => toast("You are back online.");
    window.addEventListener("offline", lost);
    window.addEventListener("online", back);
    return () => {
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", back);
    };
  }, []);

  if (online) return null;
  return (
    <div className={styles.offline}>
      <Notice tone="error">You are offline. Your order is saved on this device. Connect to the internet to send it.</Notice>
    </div>
  );
}

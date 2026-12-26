"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { business } from "@/data/business";
import { refreshMenu, useLiveMenu } from "@/features/menu/menuStore";
import { hoursRows } from "@/features/shared/contact";
import { OfflineNotice } from "./OfflineNotice";
import { TrackOrder } from "./TrackOrder";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./SiteHeader.module.css";

const usualHours = hoursRows().find((row) => row.time !== "Closed");

export function SiteHeader() {
  const { status } = useLiveMenu();

  useEffect(() => {
    void refreshMenu();
    const onVisible = () => {
      if (!document.hidden) void refreshMenu();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.home}>
          <Logo size={52} />
        </Link>
        <p className={styles.status} data-open={status?.open}>
          <Icon name="clock" size={18} />
          <span>{status?.label ?? usualHours?.time}</span>
        </p>
        <ThemeToggle />
        <a className={styles.phone} href={`tel:${business.phone}`}>
          <Icon name="phone" size={18} />
          <span className={styles.number}>{business.phoneDisplay}</span>
          <span className={styles.call}>Call</span>
        </a>
      </div>
      <OfflineNotice />
      <TrackOrder />
    </header>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/toast";
import { api } from "@/features/shared/api";
import { ThemeToggle } from "@/features/site/ThemeToggle";
import { DoneOrders } from "./DoneOrders";
import { ItemsTab } from "./ItemsTab";
import { LoginForm } from "./LoginForm";
import { OrderBoard } from "./OrderBoard";
import { useActiveOrders } from "./useActiveOrders";
import { useAlerts } from "./useAlerts";
import styles from "./Staff.module.css";

type Tab = "active" | "done" | "items";

const titles: Record<Tab, string> = { active: "Orders", done: "Finished orders", items: "Items" };

export function StaffPage() {
  /** null until the first answer shows whether this device is logged in. */
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("active");
  const [leaving, setLeaving] = useState(false);
  const alerts = useAlerts();
  const logOut = () => setLoggedIn(false);
  const board = useActiveOrders({
    enabled: loggedIn !== false,
    onLoggedIn: () => setLoggedIn(true),
    onLoggedOut: logOut,
    onNewOrders: alerts.ring,
  });

  if (loggedIn === false) {
    return (
      <main id="main" className={styles.page}>
        <LoginForm onLoggedIn={() => setLoggedIn(null)} />
      </main>
    );
  }

  const waiting = board.orders?.filter((o) => o.status === "placed").length ?? 0;

  return (
    <main id="main" className={styles.page}>
      <title>{waiting > 0 ? `(${waiting}) New orders` : "Staff orders"}</title>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Logo size={52} />
          <h1>{titles[tab]}</h1>
        </div>
        <div className={styles.tools}>
          <ThemeToggle />
          <Button variant="outline" onClick={alerts.toggle}>
            {alerts.on ? "Turn off sound" : "Turn on sound"}
          </Button>
          <Button
            variant="text"
            loading={leaving}
            onClick={async () => {
              setLeaving(true);
              const result = await api("/api/staff/logout", { method: "POST" });
              setLeaving(false);
              if (result.ok) {
                logOut();
                toast("You are logged out.");
              } else toast(`You are still logged in. ${result.message}`, "error");
            }}
          >
            Log out
          </Button>
        </div>
      </header>

      {!alerts.on && <p className={styles.hint}>Turn on sound to hear when a new order comes in. Keep this page open.</p>}

      <Segmented
        label="Show"
        value={tab}
        onChange={setTab}
        options={[
          { value: "active", label: board.orders ? `Active (${board.orders.length})` : "Active" },
          { value: "done", label: "Done" },
          { value: "items", label: "Items" },
        ]}
      />

      {tab === "active" && <OrderBoard board={board} />}
      {tab === "done" && <DoneOrders onLoggedOut={logOut} />}
      {tab === "items" && <ItemsTab onLoggedOut={logOut} />}
    </main>
  );
}

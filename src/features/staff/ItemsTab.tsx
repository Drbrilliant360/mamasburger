"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { categories } from "@/data/menu";
import { refreshMenu, useLiveMenu } from "@/features/menu/menuStore";
import { api } from "@/features/shared/api";
import { usePoll } from "@/features/shared/usePoll";
import styles from "./Staff.module.css";

export function ItemsTab({ onLoggedOut }: { onLoggedOut: () => void }) {
  const { items, soldOut, status } = useLiveMenu();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  usePoll(refreshMenu, 30_000);

  // `status` arrives with the first live answer. Until then the sold-out state is not known.
  if (!status) return <p role="status">Loading items…</p>;

  const toggle = async (id: string) => {
    if (busy) return;
    setBusy(id);
    setProblem(null);
    const result = await api(`/api/staff/items/${encodeURIComponent(id)}`, { method: "PATCH", body: { soldOut: !soldOut.has(id) } });
    if (result.ok) await refreshMenu();
    else if (result.code === "UNAUTHORIZED") onLoggedOut();
    else setProblem(result.message);
    setBusy(null);
  };

  return (
    <div className={styles.items}>
      <p>Mark an item as sold out to stop new orders for it.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      {categories.map((category) => (
        <section key={category.id}>
          <h2>{category.name}</h2>
          <ul>
            {items
              .filter((item) => item.categoryId === category.id)
              .map((item) => {
                const out = soldOut.has(item.id);
                return (
                  <li key={item.id}>
                    <span>
                      {item.name}
                      {out && <strong> Sold out</strong>}
                    </span>
                    <Button variant="outline" onClick={() => toggle(item.id)} loading={busy === item.id}>
                      {out ? "Back on sale" : "Mark sold out"}
                      <span className="visually-hidden">: {item.name}</span>
                    </Button>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

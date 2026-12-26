"use client";

import { useEffect, useMemo, useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { Segmented } from "@/components/ui/Segmented";
import { toast } from "@/components/ui/toast";
import { cart, useCart } from "@/features/cart/cartStore";
import { CartBar } from "@/features/cart/CartBar";
import { OPEN_ORDER } from "@/features/cart/openOrder";
import { CartSheet } from "@/features/cart/CartSheet";
import type { CartRow } from "@/features/cart/cartLogic";
import { orderTypes } from "@/features/shared/text";
import type { Category, MenuItem, OrderLineInput } from "@/lib/types";
import { CategoryBar } from "./CategoryBar";
import { ItemCard, type Tile } from "./ItemCard";
import { MenuProblem } from "./MenuProblem";
import { ItemSheet } from "./ItemSheet";
import { useLiveMenu } from "./menuStore";
import { useBackCloses } from "./useBackCloses";
import styles from "./MenuPage.module.css";

const tiles: Tile[] = ["sand", "peach", "lilac"];

interface Editing {
  item: MenuItem;
  /** Set when changing a line that is already in the cart. */
  row?: CartRow;
  /** Gives each opening its own fresh choices. */
  opening: number;
}

export function MenuPage({ categories, items, images }: { categories: Category[]; items: MenuItem[]; images: Record<string, string> }) {
  const live = useLiveMenu();
  const { type, rows, count, total } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [itemOpen, setItemOpen] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);

  // Live prices and names win; the built-in list keeps the page complete before they arrive.
  const current = useMemo(() => {
    const byId = new Map(live.items.map((item) => [item.id, item]));
    return items.map((item) => byId.get(item.id) ?? item);
  }, [items, live.items]);

  const inCart = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.input.itemId, (counts.get(row.input.itemId) ?? 0) + row.input.quantity);
    return counts;
  }, [rows]);

  // Checkout sends people back here to change their order.
  useEffect(() => {
    if (window.location.hash !== "#order") return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setCartOpen(true);
  }, []);

  useEffect(() => {
    const open = () => setCartOpen(true);
    window.addEventListener(OPEN_ORDER, open);
    return () => window.removeEventListener(OPEN_ORDER, open);
  }, []);

  useBackCloses(cartOpen || itemOpen, () => {
    setCartOpen(false);
    setItemOpen(false);
  });

  const openItem = (item: MenuItem, row?: CartRow) => {
    setEditing((previous) => ({ item, row, opening: (previous?.opening ?? 0) + 1 }));
    setCartOpen(false);
    setItemOpen(true);
  };

  const add = (item: MenuItem, line: OrderLineInput, replaceKey?: string) => {
    cart.put(line, replaceKey);
    toast(replaceKey ? `${item.name} updated.` : `${line.quantity} ${item.name} added to your order.`);
  };

  const closeItem = () => {
    setItemOpen(false);
    if (editing?.row) setCartOpen(true);
  };

  let index = 0;

  return (
    <div className={styles.page}>
      <div id="menu" className={styles.type}>
        <Segmented label="How would you like your order?" value={type} options={orderTypes} onChange={cart.setType} />
      </div>

      {live.status?.open === false && (
        <div className={styles.closed}>
          <Notice tone="info">{live.status.label}. You can look around and fill your order now, then place it when we open.</Notice>
        </div>
      )}

      {live.failed && (
        <div className={styles.closed}>
          <MenuProblem>We can&apos;t check what is sold out right now. You can still fill your order.</MenuProblem>
        </div>
      )}

      <CategoryBar categories={categories} />

      {categories.map((category) => (
        <section key={category.id} id={category.id} className={styles.section} aria-labelledby={`${category.id}-title`} tabIndex={-1}>
          <div className={styles.heading}>
            <h2 id={`${category.id}-title`}>{category.name}</h2>
            {category.note && <p>{category.note}</p>}
          </div>
          <ul className={styles.grid}>
            {current
              .filter((item) => item.categoryId === category.id)
              .map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  image={images[item.id]}
                  tile={tiles[index++ % tiles.length]!}
                  soldOut={live.soldOut.has(item.id)}
                  inCart={inCart.get(item.id) ?? 0}
                  onChoose={() => openItem(item)}
                  onAdd={() => add(item, { itemId: item.id, quantity: 1, optionIds: [] })}
                />
              ))}
          </ul>
        </section>
      ))}

      <CartBar count={count} total={total} onOpen={() => setCartOpen(true)} />
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} onEdit={(item, row) => openItem(item, row)} />
      {editing && (
        <ItemSheet
          key={editing.opening}
          open={itemOpen}
          item={editing.item}
          image={images[editing.item.id]}
          line={editing.row?.input}
          onClose={closeItem}
          onSave={(line) => {
            add(editing.item, line, editing.row?.key);
            closeItem();
          }}
        />
      )}
    </div>
  );
}

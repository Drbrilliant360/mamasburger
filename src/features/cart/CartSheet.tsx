"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { useSlideOnChange } from "@/components/ui/useSlideOnChange";
import { Stepper } from "@/components/ui/Stepper";
import { business } from "@/data/business";
import { useLiveMenu } from "@/features/menu/menuStore";
import { totalLabel } from "@/features/shared/text";
import { MAX_QUANTITY, formatTsh } from "@/lib/pricing";
import type { MenuItem } from "@/lib/types";
import type { CartRow } from "./cartLogic";
import { cart, useCart } from "./cartStore";
import { LineDetails } from "./LineDetails";
import styles from "./CartSheet.module.css";

export function CartSheet(props: { open: boolean; onClose: () => void; onEdit: (item: MenuItem, row: CartRow) => void }) {
  const { rows, total, type, soldOutRows, droppedCount } = useCart();
  const menu = useLiveMenu();
  const [removed, setRemoved] = useState<(NonNullable<ReturnType<typeof cart.remove>> & { name: string }) | null>(null);

  const list = useSlideOnChange<HTMLUListElement>(rows.map((row) => row.key));

  const remove = (row: CartRow) => {
    const undo = cart.remove(row.key);
    if (undo) setRemoved({ ...undo, name: row.priced.name });
  };

  const close = () => {
    setRemoved(null);
    props.onClose();
  };

  return (
    <Sheet
      open={props.open}
      onClose={close}
      title="Your order"
      side="right"
      footer={
        rows.length > 0 ? (
          <div className={styles.footer}>
            <p className={styles.total}>
              <span>{totalLabel(type)}</span>
              <strong>{formatTsh(total)}</strong>
            </p>
            {type === "delivery" && <p className={styles.fee}>{business.deliveryFeeText}</p>}
            {soldOutRows.length > 0 ? (
              <Notice tone="error">Remove the sold out {soldOutRows.length === 1 ? "item" : "items"} to continue.</Notice>
            ) : (
              // Takes the place of the panel's own Back step, so Back from checkout is the menu.
              <ButtonLink href="/checkout" replace variant="primary" size="lg" full>
                Checkout
              </ButtonLink>
            )}
          </div>
        ) : undefined
      }
    >
      <div role="status">
        {removed && (
          <div className={`appear ${styles.undo}`}>
            <span>{removed.name} removed.</span>
            <Button
              variant="text"
              onClick={() => {
                cart.restore(removed);
                setRemoved(null);
              }}
            >
              Undo
            </Button>
          </div>
        )}
      </div>

      {droppedCount > 0 && <Notice tone="info">Something in your order is no longer on the menu, so we left it out.</Notice>}

      {rows.length === 0 ? (
        <div className={`appear ${styles.empty}`}>
          <p>Your order is empty.</p>
          <Button variant="outline" onClick={close}>
            Back to the menu
          </Button>
        </div>
      ) : (
        <ul ref={list} className={styles.list}>
          {rows.map((row) => {
            const item = menu.items.find((i) => i.id === row.input.itemId);
            return (
              <li key={row.key} className={styles.row}>
                <LineDetails line={row.priced} soldOut={menu.soldOut.has(row.input.itemId)} />
                <div className={styles.actions}>
                  <Stepper
                    value={row.input.quantity}
                    min={1}
                    max={MAX_QUANTITY}
                    onChange={(quantity) => cart.setQuantity(row.key, quantity)}
                    label={`Quantity of ${row.priced.name}`}
                  />
                  {item && (
                    <Button variant="text" onClick={() => props.onEdit(item, row)}>
                      Edit<span className="visually-hidden"> {row.priced.name}</span>
                    </Button>
                  )}
                  <Button variant="text" onClick={() => remove(row)}>
                    Remove<span className="visually-hidden"> {row.priced.name}</span>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}

"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextAreaField } from "@/components/ui/Field";
import { FoodImage } from "@/components/ui/FoodImage";
import { OptionRow } from "@/components/ui/OptionRow";
import { Sheet } from "@/components/ui/Sheet";
import { Stepper } from "@/components/ui/Stepper";
import { NOTE_MAX } from "@/features/cart/cartLogic";
import { MAX_QUANTITY, formatTsh, priceLine } from "@/lib/pricing";
import type { MenuItem, OptionGroup, OrderLineInput } from "@/lib/types";
import { kindOf } from "./ItemCard";
import styles from "./ItemSheet.module.css";

/** Required groups start on their cheapest choice, which is the smallest size. */
const defaults = (item: MenuItem) =>
  item.groups
    .filter((g) => g.min > 0 && g.options.length > 0)
    .map((g) => g.options.reduce((low, o) => (o.price < low.price ? o : low)).id);

export function ItemSheet(props: {
  open: boolean;
  item: MenuItem;
  image?: string;
  /** The cart line being changed, if any. */
  line?: OrderLineInput;
  onClose: () => void;
  onSave: (line: OrderLineInput) => void;
}) {
  const { open, item, image, line, onClose, onSave } = props;
  const [optionIds, setOptionIds] = useState(() => line?.optionIds ?? defaults(item));
  const [quantity, setQuantity] = useState(line?.quantity ?? 1);
  const [note, setNote] = useState(line?.note ?? "");
  const name = useId();

  const choice = { itemId: item.id, quantity, optionIds, note };
  const priced = priceLine(choice, [item]);

  const toggle = (group: OptionGroup, id: string, on: boolean) =>
    setOptionIds((ids) => {
      const kept = group.max === 1 ? ids.filter((i) => !group.options.some((o) => o.id === i)) : ids.filter((i) => i !== id);
      return on ? [...kept, id] : kept;
    });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item.name}
      footer={
        <div className={styles.footer}>
          <Stepper value={quantity} min={1} max={MAX_QUANTITY} onChange={setQuantity} label={`Quantity of ${item.name}`} />
          <Button variant="primary" size="lg" full disabled={!priced.ok} onClick={() => onSave(choice)}>
            <span>
              {line ? "Update" : "Add to order"} ·{" "}
              {priced.ok && <span className={styles.price}>{formatTsh(priced.line.lineTotal)}</span>}
            </span>
          </Button>
        </div>
      }
    >
      <div className={styles.intro}>
        <div className={styles.photo}>
          <FoodImage src={image} alt="" tile="sand" kind={kindOf(item)} sizes="140px" />
        </div>
        {item.description && <p>{item.description}</p>}
      </div>

      {item.groups.map((group) => {
        const picked = group.options.filter((o) => optionIds.includes(o.id)).length;
        return (
          <fieldset key={group.id} className={styles.group}>
            <legend>
              {group.name} <span>{group.min > 0 ? "Choose one" : "Optional"}</span>
            </legend>
            {group.options.map((option) => {
              const checked = optionIds.includes(option.id);
              return (
                <OptionRow
                  key={option.id}
                  type={group.max === 1 ? "radio" : "checkbox"}
                  name={`${name}-${group.id}`}
                  checked={checked}
                  onChange={() => toggle(group, option.id, group.max === 1 || !checked)}
                  label={option.name}
                  detail={
                    group.min > 0 ? formatTsh(item.basePrice + option.price) : option.price > 0 ? `+${formatTsh(option.price)}` : "Free"
                  }
                  disabled={group.max > 1 && !checked && picked >= group.max}
                />
              );
            })}
          </fieldset>
        );
      })}

      <TextAreaField
        label="Note for the kitchen"
        optional
        rows={2}
        maxLength={NOTE_MAX}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </Sheet>
  );
}

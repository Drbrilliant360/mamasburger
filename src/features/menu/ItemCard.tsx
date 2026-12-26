import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FoodImage } from "@/components/ui/FoodImage";
import { Icon } from "@/components/ui/Icon";
import { formatTsh } from "@/lib/pricing";
import type { MenuItem } from "@/lib/types";
import styles from "./ItemCard.module.css";

export type Tile = "sand" | "peach" | "lilac" | "terracotta";

const kinds: Record<string, "burger" | "side" | "drink"> = { starters: "side", milkshakes: "drink", drinks: "drink" };
export const kindOf = (item: MenuItem) => kinds[item.categoryId] ?? "burger";

/** The least this item can cost, and whether there are dearer sizes. */
function startingPrice(item: MenuItem) {
  let price = item.basePrice;
  let varies = false;
  for (const group of item.groups) {
    if (group.min < 1) continue;
    const prices = group.options.map((o) => o.price);
    price += Math.min(...prices);
    varies ||= new Set(prices).size > 1;
  }
  return { price, varies };
}

export function ItemCard(props: {
  item: MenuItem;
  image?: string;
  tile: Tile;
  soldOut: boolean;
  inCart: number;
  onChoose: () => void;
  onAdd: () => void;
}) {
  const { item, image, tile, soldOut, inCart } = props;
  const { price, varies } = startingPrice(item);
  const hasOptions = item.groups.length > 0;

  // Items without choices are added on the spot, so the button itself confirms it.
  const [added, setAdded] = useState(0);
  useEffect(() => {
    if (added === 0) return;
    const timer = setTimeout(() => setAdded(0), 1200);
    return () => clearTimeout(timer);
  }, [added]);
  const addNow = () => {
    props.onAdd();
    setAdded((n) => n + 1);
  };

  return (
    <li className={styles.card} data-sold-out={soldOut || undefined}>
      <div className={styles.photo}>
        <FoodImage src={image} alt="" tile={tile} kind={kindOf(item)} sizes="(min-width: 960px) 376px, (min-width: 640px) 46vw, 112px" />
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>{item.name}</h3>
        {(item.popular || soldOut) && (
          <p className={styles.badge}>
            <Badge tone={soldOut ? "outline" : "lemon"}>{soldOut ? "Sold out" : "Popular"}</Badge>
          </p>
        )}
        {item.description && <p className={styles.description}>{item.description}</p>}
        <div className={styles.buy}>
          <p className={styles.price}>
            {varies && <span className={styles.from}>from </span>}
            {formatTsh(price)}
            {inCart > 0 && <span className={styles.inCart}>{inCart} in order</span>}
          </p>
          {!soldOut && (
            <Button
              variant="primary"
              className={hasOptions ? styles.stretched : undefined}
              onClick={hasOptions ? props.onChoose : addNow}
              aria-haspopup={hasOptions ? "dialog" : undefined}
            >
              <span className={styles.label} data-added={added > 0 || undefined}>
                <span>
                  Add<span className="visually-hidden"> {item.name}</span>
                </span>
                <span aria-hidden="true">
                  <Icon name="check" size={22} />
                </span>
              </span>
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

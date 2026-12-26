import { Badge } from "@/components/ui/Badge";
import { formatTsh } from "@/lib/pricing";
import type { PricedLine } from "@/lib/types";
import styles from "./LineDetails.module.css";

/** One ordered item in words. Used in the cart, checkout, order page and staff board. */
export function LineDetails(props: { line: PricedLine; soldOut?: boolean; showQuantity?: boolean; showPrice?: boolean }) {
  const { line, soldOut, showQuantity, showPrice = true } = props;
  return (
    <div className={styles.line}>
      <div className={styles.what}>
        <p className={styles.name}>
          {showQuantity && <span>{line.quantity} × </span>}
          {line.name}
        </p>
        {line.options.length > 0 && <p className={styles.detail}>{line.options.map((o) => o.name).join(", ")}</p>}
        {line.note && <p className={styles.detail}>Note: {line.note}</p>}
        {soldOut && <Badge tone="outline">Sold out</Badge>}
      </div>
      {showPrice && <p className={styles.price}>{formatTsh(line.lineTotal)}</p>}
    </div>
  );
}

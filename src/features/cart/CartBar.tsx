import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatTsh } from "@/lib/pricing";
import styles from "./CartBar.module.css";

/** A button in the corner on wider screens; phones have the bottom bar. Slides in with the first item. */
export function CartBar({ count, total, onOpen }: { count: number; total: number; onOpen: () => void }) {
  // Keeps the last numbers while it slides away, so it never shows an empty order.
  const [shown, setShown] = useState({ count, total });
  if (count > 0 && (shown.count !== count || shown.total !== total)) setShown({ count, total });

  return (
    <div className={styles.bar} data-shown={count > 0 || undefined} inert={count === 0}>
      <Button variant="primary" size="lg" full onClick={onOpen} aria-haspopup="dialog">
        <span className={styles.content}>
          <Icon name="bag" size={22} />
          <span>
            View order ·{" "}
            <span key={shown.count} className={styles.count}>
              {shown.count}
            </span>
            <span className="visually-hidden"> {shown.count === 1 ? "item" : "items"}</span>
          </span>
          <strong>{formatTsh(shown.total)}</strong>
        </span>
      </Button>
    </div>
  );
}

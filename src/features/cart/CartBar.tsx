import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatTsh } from "@/lib/pricing";
import styles from "./CartBar.module.css";

/** Full-width bar on phones, a button in the corner on wider screens. */
export function CartBar({ count, total, onOpen }: { count: number; total: number; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className={styles.bar}>
      <Button variant="primary" size="lg" full onClick={onOpen} aria-haspopup="dialog">
        <span className={styles.content}>
          <Icon name="bag" size={22} />
          <span>
            View order · {count}
            <span className="visually-hidden"> {count === 1 ? "item" : "items"}</span>
          </span>
          <strong>{formatTsh(total)}</strong>
        </span>
      </Button>
    </div>
  );
}

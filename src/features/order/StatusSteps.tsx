import { Icon } from "@/components/ui/Icon";
import { statusLabel } from "@/features/shared/text";
import type { OrderStatus, OrderType, PublicOrder } from "@/lib/types";
import styles from "./OrderPage.module.css";

const steps: Record<OrderType, OrderStatus[]> = {
  delivery: ["placed", "preparing", "ready", "out_for_delivery", "completed"],
  takeaway: ["placed", "preparing", "ready", "completed"],
};

export function statusMessage({ status, type }: PublicOrder): string {
  switch (status) {
    case "placed":
      return "We have your order. The kitchen will start on it soon.";
    case "preparing":
      return "The kitchen is making your food.";
    case "ready":
      return type === "delivery" ? "Your food is ready and waiting for the rider." : "Your food is ready. Come and collect it.";
    case "out_for_delivery":
      return "Your food is on its way to you.";
    case "completed":
      return "All done. Enjoy your food!";
    case "cancelled":
      return "This order is cancelled.";
  }
}

export function StatusSteps({ status, type }: { status: OrderStatus; type: OrderType }) {
  const list = steps[type];
  const at = list.indexOf(status);
  return (
    <>
      {status !== "completed" && (
        <p className={styles.count}>
          Step {at + 1} of {list.length}
        </p>
      )}
      <ol className={styles.steps}>
        {list.map((step, index) => {
          const done = index < at || status === "completed";
          return (
            <li key={step} data-state={done ? "done" : index === at ? "current" : "next"} aria-current={index === at ? "step" : undefined}>
              <span className={styles.dot}>{done && <Icon name="check" size={16} />}</span>
              <span>
                {statusLabel(step, type)}
                {done && <span className="visually-hidden"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

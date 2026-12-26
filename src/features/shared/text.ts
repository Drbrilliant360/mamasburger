import type { OrderStatus, OrderType } from "@/lib/types";

export const totalLabel = (type: OrderType) => (type === "delivery" ? "Food total" : "Total");
export const itemCount = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

export function statusLabel(status: OrderStatus, type: OrderType): string {
  switch (status) {
    case "placed":
      return "Order placed";
    case "preparing":
      return "Preparing";
    case "ready":
      return type === "delivery" ? "Ready to go" : "Ready to collect";
    case "out_for_delivery":
      return "Out for delivery";
    case "completed":
      return type === "delivery" ? "Delivered" : "Collected";
    case "cancelled":
      return "Cancelled";
  }
}

export const orderTypes: { value: OrderType; label: string }[] = [
  { value: "delivery", label: "Delivery" },
  { value: "takeaway", label: "Takeaway" },
];

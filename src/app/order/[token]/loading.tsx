import { OrderSkeleton } from "@/features/order/OrderSkeleton";
import { SiteHeader } from "@/features/site/SiteHeader";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <OrderSkeleton />
      </main>
    </>
  );
}

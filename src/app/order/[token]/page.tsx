import type { Metadata } from "next";
import { OrderPage } from "@/features/order/OrderPage";
import { SiteFooter } from "@/features/site/SiteFooter";
import { SiteHeader } from "@/features/site/SiteHeader";

// The address is private to the customer: keep it out of search and out of links to other sites.
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <>
      <SiteHeader />
      <main id="main">
        <OrderPage token={token} />
      </main>
      <SiteFooter />
    </>
  );
}

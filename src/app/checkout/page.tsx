import type { Metadata } from "next";
import { CheckoutPage } from "@/features/checkout/CheckoutPage";
import { SiteFooter } from "@/features/site/SiteFooter";
import { SiteHeader } from "@/features/site/SiteHeader";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <CheckoutPage />
      </main>
      <SiteFooter />
    </>
  );
}

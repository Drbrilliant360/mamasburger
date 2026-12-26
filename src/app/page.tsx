import type { Metadata } from "next";
import { business } from "@/data/business";
import { categories, menuItems } from "@/data/menu";
import { Hero } from "@/features/menu/Hero";
import { MealBand } from "@/features/menu/MealBand";
import { MenuPage } from "@/features/menu/MenuPage";
import { itemImages } from "@/features/menu/images";
import { restaurantJsonLd } from "@/features/menu/jsonLd";
import { SiteFooter } from "@/features/site/SiteFooter";
import { SiteHeader } from "@/features/site/SiteHeader";

const title = `${business.name} | Order burgers in Dar es Salaam`;
const description = `Order smash burgers, burgers, wings, fries and milkshakes from ${business.name}, ${business.address}. Delivery or takeaway, pay with cash.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description, type: "website", siteName: business.name, locale: "en_TZ" },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: restaurantJsonLd() }} />
      <SiteHeader />
      <main id="main">
        <Hero />
        <MenuPage categories={categories} items={menuItems} images={itemImages()} />
        <MealBand />
      </main>
      <SiteFooter />
    </>
  );
}

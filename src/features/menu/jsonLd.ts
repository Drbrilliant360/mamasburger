import { business } from "@/data/business";
import { categories, menuItems } from "@/data/menu";
import type { MenuItem } from "@/lib/types";
import { schemaHours } from "@/features/shared/contact";

const offer = (price: number, name?: string) => ({ "@type": "Offer", ...(name ? { name } : {}), price, priceCurrency: "TZS" });

function offers(item: MenuItem) {
  const sizes = item.groups.find((g) => g.min === 1);
  return sizes ? sizes.options.map((o) => offer(item.basePrice + o.price, o.name)) : offer(item.basePrice);
}

export function restaurantJsonLd(): string {
  const [street, city] = business.address.split(", ");
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: business.name,
    telephone: business.phone,
    servesCuisine: "Burgers",
    address: { "@type": "PostalAddress", streetAddress: street, addressLocality: city, addressCountry: "TZ" },
    openingHoursSpecification: schemaHours(),
    sameAs: [business.instagram],
    paymentAccepted: "Cash",
    currenciesAccepted: "TZS",
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: categories.map((category) => ({
        "@type": "MenuSection",
        name: category.name,
        hasMenuItem: menuItems
          .filter((item) => item.categoryId === category.id)
          .map((item) => ({
            "@type": "MenuItem",
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            offers: offers(item),
          })),
      })),
    },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

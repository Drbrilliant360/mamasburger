import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/Toaster";
import { business } from "@/data/business";
import { pageColor, themeScript } from "@/features/site/themeScript";
import "./globals.css";

// Loaded through next/font so the one Latin file is preloaded and the fallback
// is size-matched, which stops text jumping on slow connections.
const outfit = localFont({
  src: "../../node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-outfit",
});

const description =
  "Order burgers, wings, fries and milkshakes from Big Mamma's Burger in Dar es Salaam. Delivery or takeaway, pay with cash.";

export const metadata: Metadata = {
  title: { default: business.name, template: `%s | ${business.name}` },
  description,
  applicationName: business.name,
  icons: { icon: "/images/icon-512.png", apple: "/images/icon-512.png" },
  openGraph: { type: "website", siteName: business.name, title: business.name, description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The page shrinks with the keyboard, so sheet footers stay above it.
  interactiveWidget: "resizes-content",
  themeColor: pageColor.light,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={outfit.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}

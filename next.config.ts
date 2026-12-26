import type { NextConfig } from "next";
import { trustedHops } from "./src/server/client";

const production = process.env.NODE_ENV === "production";

// NEXT_PHASE is only set while building, so this shows when the server starts.
if (production && !process.env.NEXT_PHASE && !trustedHops()) {
  console.warn(
    "\n[security] TRUST_PROXY IS NOT SET, or is not a number. All visitors share one limit, so one person can stop " +
      "all orders and lock staff out of signing in. Set it before launch: see .env.example.\n",
  );
}

const csp = [
  "default-src 'self'",
  // 'unsafe-inline': Next starts each page from inline scripts. A nonce would avoid it, but forces every
  // page to be rendered per request, which is slower on mobile data. React escapes all customer text, and
  // scripts from other sites stay blocked. 'unsafe-eval' is for React's debugging tools in development only.
  `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
  // 'unsafe-inline': style attributes from React and next/image.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  // Development reloads over a WebSocket.
  `connect-src 'self'${production ? "" : " ws:"}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const common = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(production ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

/** Pages about one customer or for staff. The order link is a secret, so it is never sent as a referrer. */
const privatePage = [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cache-Control", value: "no-store" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const config: NextConfig = {
  // Lets several builds run side by side without sharing a folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ["better-sqlite3"],
  // Only our own photos, by plain names. Any other address would be fetched and written to the log as typed,
  // line breaks included, so a stranger could forge log entries.
  images: { localPatterns: [{ pathname: "/images/+([a-zA-Z0-9_-]).@(webp|avif|png|jpg)", search: "" }] },
  // When two rules set the same header, the later one wins.
  headers: async () => [
    { source: "/:path*", headers: common },
    { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    { source: "/order/:path*", headers: privatePage },
    { source: "/staff/:path*", headers: privatePage },
  ],
};

export default config;

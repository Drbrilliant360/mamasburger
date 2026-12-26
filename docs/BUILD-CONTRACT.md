# Build contract

Ordering site for Big Mamma's Burger, Dar es Salaam. Most customers are on mid-range Android phones and mobile data.
**Goal: hungry to ordered in under a minute.** Read `ORDERING-FLOW.md` (structure) and `DESIGN-SITE-FLOW.md` (look). Where they differ from this file, this file wins.

## Decisions

- One restaurant, so no branch screen. **The menu is the home page.**
- Delivery or Takeaway is a switch on the menu, default Delivery, changeable in checkout.
- Guest ordering only: name and phone. No accounts, no email.
- Cash on delivery/pickup only for now.
- No invented facts. No fees, times, offers, reviews or ratings that are not in `src/data/`. Delivery fee text comes from `business.deliveryFeeText`; totals are labelled "Food total" for delivery.
- Checkout is one short page, not three steps: details, summary and "Place order" together.
- An item with no required options is added in one tap. Others open the item sheet, with the first (smallest) size preselected and prices visible.
- Prices come only from `src/lib/pricing.ts`. The browser never sends a price except `expectedTotal`.
- Search is not needed for 19 items.

## File ownership

| Owner | Files |
|---|---|
| Shared, do not edit | `src/lib/types.ts`, `src/lib/pricing.ts`, `src/data/*`, `package.json`, `tsconfig.json`, `tests/menu.test.ts` |
| UI | `src/app/globals.css`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/components/ui/**` |
| Frontend | `src/app/page.tsx`, `src/app/checkout/**`, `src/app/order/**`, `src/app/staff/**`, `src/features/**` |
| Backend | `src/server/**`, `src/app/api/**`, `next.config.ts`, `.env.example`, `tests/server/**` |
| Images | `public/images/**` |

Need a change in someone else's file? Say so in your report. Do not commit; the lead does. Do not add dependencies. Do not run `next build` or `next dev` in the repo folder while others work (shared `.next`): use `npx tsc --noEmit` and vitest, or set `NEXT_DIST_DIR` to your own folder (`next.config.ts` reads it) and your own port.

## HTTP API

JSON. Errors are always `ApiError` from `types.ts`, with a message fit to show a customer.

| Request | Success | Errors |
|---|---|---|
| `GET /api/menu` | 200 `MenuResponse` | |
| `POST /api/orders` + header `Idempotency-Key: <uuid>`; body `CreateOrderInput` | 201 `CreateOrderResponse`; same key again returns the first result with 200 | 400 INVALID (with `fields`), 409 SOLD_OUT, 409 PRICE_CHANGED, 409 CLOSED, 429 RATE_LIMITED |
| `GET /api/orders/{token}` | 200 `PublicOrder` | 404 |
| `POST /api/orders/{token}/cancel` | 200 `PublicOrder` | 404, 409 NOT_ALLOWED once preparing |
| `POST /api/staff/login` `{password}` | 200 `{ok:true}`, sets cookie | 401, 429 |
| `POST /api/staff/logout` | 200 `{ok:true}` | |
| `GET /api/staff/orders?view=active\|done` | 200 `{orders: StaffOrder[]}` newest first, done limited to 50 | 401 |
| `PATCH /api/staff/orders/{id}` `{status}` | 200 `StaffOrder` | 401, 404, 409 NOT_ALLOWED |
| `PATCH /api/staff/items/{id}` `{soldOut}` | 200 `{ok:true}` | 401, 404 |

`fields` keys match `CreateOrderInput` names (`name`, `phone`, `area`, `addressDetails`, `note`).

Status moves: `placed → preparing → ready → out_for_delivery (delivery only) → completed`; takeaway goes `ready → completed`. Staff may cancel any unfinished order. Customers may cancel only while `placed`.

## Shared UI components

Named exports from `@/components/ui/<File>`. CSS Modules. Native attributes pass through.

| File | Export and props |
|---|---|
| `Button` | `Button` {variant: "primary"\|"outline"\|"text"; size?: "md"\|"lg"; full?; loading?} + button attrs; `ButtonLink` same + `href` (Next Link) |
| `Sheet` | `Sheet` {open; onClose; title; children; footer?; side?: "bottom"\|"right"}. Native `<dialog>`; bottom sheet on phones; `side="right"` is a drawer from 768px; default is centred from 768px. Sticky footer. Closes on Escape, backdrop and close button; focus returns |
| `Stepper` | `Stepper` {value; min?; max?; onChange; label} |
| `OptionRow` | `OptionRow` {type: "radio"\|"checkbox"; name; checked; onChange; label; detail?; disabled?} |
| `Field` | `Field` {label; error?; hint?; optional?} + input attrs; `TextAreaField` same for textarea |
| `Segmented` | `Segmented` {label; value; options: {value;label}[]; onChange} generic on value |
| `Badge` | `Badge` {tone?: "lemon"\|"sage"\|"outline"; children} |
| `Notice` | `Notice` {tone?: "info"\|"error"\|"success"; children} with the right live role |
| `FoodImage` | `FoodImage` {src?; alt; tile: "sand"\|"peach"\|"lilac"\|"terracotta"; priority?; sizes?}. Square. Without `src`, shows a calm coloured tile with a small burger/cup line icon chosen by `kind?: "burger"\|"side"\|"drink"` |
| `Tilt` | `Tilt` {children; dir?: "up"\|"down"; as?} |
| `Logo` | `Logo` {size?: number} using `/images/logo.webp`, alt "Big Mamma's Burger" |
| `Icon` | `Icon` {name: "bag"\|"phone"\|"whatsapp"\|"instagram"\|"clock"\|"pin"\|"arrow"\|"close"\|"plus"\|"minus"\|"check"; size?} inline SVG, aria-hidden |

Tokens are CSS variables on `:root` in `globals.css`: `--cream --forest --lemon --sage --olive --white --tile-sand --tile-peach --tile-lilac --tile-terracotta --error --space-1..--space-9 --text-sm --text-base --text-lg --text-heading --text-hero --track-ui --track-display --container --focus --ease --dur`.

## Quality bar

- WCAG 2.2 AA, touch targets 44px or more, everything works by keyboard, inputs 16px or more, `prefers-reduced-motion` respected.
- No text hidden until an animation runs. No layout shift.
- Plain, short, friendly English.
- Works from 320px wide.

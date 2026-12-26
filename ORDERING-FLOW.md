# Mama's Burger: Ordering Flow

The structure and flow our ordering site will follow, taken from [chickzing.com](https://chickzing.com/). **Nothing is built yet.**

- **This file** decides screens, order of steps, navigation and behaviour.
- **[DESIGN-SITE-FLOW.md](DESIGN-SITE-FLOW.md)** decides how it looks (Limón style). We copy Chickzing's structure, not its colours, logo, photos or text.

**How it was studied:** in Chromium on 26 December 2026, desktop (1440px) and phone (390px), both branches, delivery and takeaway, as a guest, up to the final Review screen. No order was placed.

| Mark | Meaning |
|---|---|
| (no mark) | Seen on the live site |
| **[code]** | Found in the site's code, not seen on screen |
| **[ours]** | Our suggestion, not on Chickzing |

---

## 1. The whole flow

```mermaid
flowchart TD
  A[1. Choose branch] --> B[2. Delivery or Takeaway]
  B --> C[3. Menu]
  C --> D[4. Item drawer: options and quantity]
  D -->|Add to Order| E{Delivery and no address yet?}
  E -->|Yes| F[5. Delivery address]
  E -->|No| C
  F --> C
  C -->|Floating cart| G[6. Cart drawer]
  G -->|Continue as Guest| H[7. Guest notice]
  G -->|Proceed to Checkout| I[8. Checkout: Details]
  H --> I
  I --> J[9. Checkout: Payment]
  J --> K[10. Checkout: Review]
  K -->|Pay| L[11. Order placed and status]
```

The menu is the centre of the site. Item, address and cart all open **on top of** it, so the customer never loses their place. Only checkout is a separate page.

---

## 2. Pages and navigation

| Page | Address | Purpose |
|---|---|---|
| Start | `/` | Branch, then order type |
| Menu | `/menu?order_type=delivery` or `take-away` | Browse and add |
| Checkout | `/checkout` | Three steps on one page |
| About | `/about` | Story, three values, visit details |
| Reviews | `/reviews` | Average, star breakdown, review list |
| Account | `/account` | Sign in by emailed code |
| Opening hours | `/opening-hours` | Weekly hours per service type |
| Delivery areas | `/delivery-areas` | Zones, average time, fee |
| Help | `/help` | Contact, FAQ, message form |
| Policies | `/refund-policy`, `/cancellation-policy`, `/shipping-policy`, `/privacy`, `/terms` | Legal text |

The order type stays in the address on every page.

**Header, desktop:** logo and branch name (returns to Start) · Menu, About, Reviews · order type switch, search, account. Pages other than the menu show a Cart button.

**Header, phone:** logo and branch · order type · account · menu button. The menu opens from the right with Menu, About, Reviews, Delivery Areas, Opening Hours.

**Footer:** branch and tagline · Discover (Menu, About, Reviews, Hours, Areas) · Help and policies · today's hours · phone, email, address · app links · Privacy, Terms, Shipping.

**Floating buttons on the menu:** WhatsApp (with a ready-written message) and Call at lower left; cart at lower right once it has an item; back-to-top after scrolling.

---

## 3. Screen by screen

### 1. Choose branch

One centred card over a food photo: logo, "Select a location to get started", search field, "Use Current Location", then branch cards. Each card shows name, address and **Open now / Closed**.

### 2. Choose order type

Same card, next step: "Change" to go back, chosen branch with its open status, "How would you like to order?", then **Delivery** and **Takeaway**. App download links below.

One tap opens the menu. No address is asked for yet.

### 3. Menu

Top to bottom:

1. **Intro:** open status, "Our Menu", counts (dishes, categories, vegetarian), tagline, and a promotional image slider.
2. **Popular:** a sideways row of best sellers with a badge. Shown on one branch only.
3. **Category bar:** sideways chips that stick under the header and highlight the section being viewed.
4. **Category sections:** a wide banner, then the items.
5. **Footer.**

On phones the slider comes first, and a search bar sits above the category chips.

**Two card layouts, by category:**

| Layout | Content |
|---|---|
| Tall, 4 per row on desktop | Photo with the price on it, name, Add to Cart |
| Wide | Photo left; name, description, price, Add right |

Sold-out items stay visible with a "Sold Out" label and no Add button.

**Search:** a full-screen overlay with live results showing photo, name, description and price.

### 4. Item drawer

Opens over the menu from a card or its Add button.

- Photo, favourite and close buttons, name, description, share links.
- **Option groups**, each with a title, count such as "0/2 selected", and a **Required** or **Optional** label that turns green when complete.
- Pick-one groups use round buttons, pick-several use tick boxes.
- Extras show their price, such as "+TSh 2,000". Sold-out options are labelled.
- Special instructions.
- **Fixed bottom bar:** quantity, and "Add to Order" with the price.

If a required choice is missing, the item is not added. A message says "Select 2 options for…" and the group is outlined in red.

### 5. Delivery address

Asked once, **after the first item is added**, delivery only.

1. "Use your current location?" → **Allow** or **Search manually**.
2. Manual: a searchable list of areas, each with its delivery fee.
3. Confirm: address, distance from the store, fee, **required** delivery notes (street, flat, landmark).
4. The button repeats the fee: "Confirm (Delivery TSh 3,000)".

Fees are set per area. Chickzing lists 22, from TSh 2,000 to 8,000.

### 6. Cart drawer

Opened from the floating cart button, which shows item count and total. Slides in from the right.

- Each item: photo, name, chosen options, price, quantity, edit button.
- Clear cart.
- Price, packaging charge, grand total.
- **Proceed to Checkout**, and a smaller **Continue as Guest** link.

### 7. Guest notice

States that only name and phone are needed, email is optional, no code is required, and tracking still works. **Cancel** or **Continue**.

### 8. Checkout, step 1: Details

A progress bar shows Details → Payment → Review. An order summary stays at the right on desktop.

| Block | Guest | Signing in |
|---|---|---|
| Order type | Delivery / Takeaway, can still change | Same |
| Time | "ASAP (20-30 min)" or a 10-minute slot today | Same |
| Contact | Full name, phone (+255), email optional | Email, confirmed by code; phone next if needed |
| Address (delivery) | Address with Change | Same |
| Instructions | Optional text | Same |

Missing fields outline the block in red and explain what is needed.

### 9. Checkout, step 2: Payment

- **Pay on delivery** or **pay on takeaway:** Cash, or Card on arrival.
- **Tip:** none, 10%, 15%, 20% or custom.
- Back, or Review Order.

Only pay-on-arrival options were offered to us. Online card payment exists in the code **[code]**, but we did not see it on either branch.

### 10. Checkout, step 3: Review

Items, delivery or pickup details, time, payment method, all charges, contact details. **Back**, or **Pay TSh …**, which places the order.

### 11. After ordering [code]

We stopped before this point, so the screens are unseen. The code contains an "Order Placed Successfully" message and these statuses:

`Order placed → Preparing → Ready → Out for delivery → Delivered / Completed`, plus `Cancelled`.

It also has order history, order again, request cancellation, saved addresses, favourites, loyalty points, vouchers, gift cards and table reservations.

---

## 4. Rules behind the flow

| Rule | Detail |
|---|---|
| Menu belongs to a branch | Items, sold-out status, hours and phone differ per branch |
| Total | Items + extras + packaging + delivery fee + tip − discounts |
| Packaging | TSh 1,000 on our one-item test order. How it scales is unknown |
| Delivery fee | Fixed per area |
| Hours | Set separately for delivery, takeaway and dine-in |

Example from the study: item 16,000 + delivery 3,000 + packaging 1,000 = **TSh 20,000**.

---

## 5. Usability: keep and fix

**Keep:**

- Two taps from opening the site to the menu.
- Browse first, address later.
- Item, address and cart open over the menu.
- Order without an account.
- Clear required choices, with the price on the button.
- Delivery fee shown before checkout.

**Suggested fixes [ours].** None changes the order of the steps. Approve or reject each one.

| # | Problem seen | Suggested fix |
|---|---|---|
| 1 | "Proceed to Checkout" leads to email sign-in, and guest is a faint link | Two equal buttons: "Continue as guest" and "Sign in" |
| 2 | The cart said 17,000 straight after adding a 16,000 item, unexplained until the cart is opened | Show "+ packaging" beside the total |
| 3 | Review lists option group names but not the choices made | Show the actual choices |
| 4 | The last button says "Pay" even for cash | Say "Place order" for cash |
| 5 | The Delivery Areas page showed no areas, though the address step lists 22 | One shared list for both |
| 6 | Hours differ: the tagline says 11:00–10:30pm, the hours page 11:30am–9:49pm or 10:19pm, closed Monday | One source for hours |
| 7 | "Takeaway" is called "Pickup" in the header | One word everywhere |
| 8 | Searching "burger" missed a burger whose name lacks the word | Also search category and description |
| 9 | On phones, WhatsApp and Call cover the food cards | One smaller help button |
| 10 | Prices are inside promotional images | Clean photos, prices as text |

---

## 6. What we need before building

**Decisions**

1. How many branches? With only one, do we skip screen 1?
2. Delivery, takeaway, or dine-in too?
3. Payment: cash and card on arrival only, or online and mobile money too?
4. Guest ordering, accounts, or both?
5. Where do orders arrive: a dashboard, a POS, WhatsApp or email? Chickzing runs on a ready-made service, ePOSmatic.
6. Which of the fixes above do you want?
7. First version: include loyalty, vouchers, favourites and reservations, or leave them for later?

**Content**

- Menu: categories, items, descriptions, prices, photos, sold-out rules.
- Option groups per item: required or optional, how many, extra cost.
- Delivery areas and fees, packaging charge, hours per service.
- Branch names, addresses, phone and WhatsApp numbers.
- Policy texts.

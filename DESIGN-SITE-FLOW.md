# Mama's Burger: Design Site Flow

How to apply the **Limón** style to the Mama's Burger site: what the style is, which pages exist, how a visitor moves through them, and how each section looks.

- **Style reference:** [Limón on Refero Styles](https://styles.refero.design/style/f1b6a7d6-1ecb-4f1c-95b0-e03323363999) (original site: limonoslo.no)
- **Status:** draft, before the site brief. The style rules (sections 1–3) come from the reference. The pages and flow (sections 4–6) are a proposal for a burger restaurant and will change once the brief arrives.
- Items marked **[ours]** are our decisions where the reference is silent or contradicts itself.
- Items in `[brackets]` are content we still need. Do not invent it.

---

## 1. The style in brief

**"Moody brasserie under candlelight."** Near-black rooms, food lit like a still life, one flash of lemon yellow.

Five things make it recognisable. If one is missing, it is no longer this style:

1. **Dark first.** Black Olive is the default canvas. Cream sections are pauses between dark ones.
2. **One accent.** Lemon Zest is the only bright colour, and it is rare enough to stay loud.
3. **Wide-tracked type.** Letter-spacing grows with size, so headlines read like a lit sign.
4. **Square and flat.** 0–1px corners. No shadows, glows or gradients.
5. **Food is the decoration.** Large, frameless photos. No illustrations, patterns or stock lifestyle shots.

---

## 2. Tokens

### Colour

| Name | Hex | Use | Never |
|---|---|---|---|
| Black Olive | `#1d0b0d` | Page canvas, hero, footer, text on cream | |
| Warm Cream | `#fcf9f0` | Light sections, text on dark | |
| Lemon Zest | `#f7ea48` | Primary button fill, display headlines, both on dark | On cream or white; as a tint |
| Forest Ink | `#103b15` | Headings, body, links on cream | Text on Black Olive |
| Sage Mist | `#dbe2dc` | Hairline dividers | Text on cream |
| Pure White | `#ffffff` | Icon strokes, active nav outline | Section background |

**Contrast, calculated** (WCAG AA needs 4.5 for body text, 3 for large text):

| Pair | Ratio | Verdict |
|---|---|---|
| Cream on Black Olive | 18.0 | Use |
| Lemon on Black Olive | 15.2 | Use |
| Forest Ink on Cream | 12.0 | Use |
| Forest Ink on Black Olive | 1.5 | Fails |
| Lemon on Cream | 1.2 | Fails |
| Sage on Cream | 1.3 | Decorative lines only |

### Type

The original font is **VenusCom**. Use it only with a web licence. Otherwise use **Outfit**, one of the substitutes the reference names **[ours]**.

| Role | Desktop | Mobile **[ours]** | Line height | Tracking | Weight |
|---|---|---|---|---|---|
| Display XL (hero) | 75px | 46px | 1.0 | 0.06em | 400 |
| Display | 68px | 46px | 1.01 | 0.06em | 400 |
| Heading L / wordmark | 46px | 30px | 1.1 | 0.04em | 500 |
| Heading | 36px | 30px | 1.15 | 0.03em | 500 |
| Heading S | 30px | 26px | 1.15 | 0.03em | 500 |
| Subheading | 26px | 22px | 1.2 | 0.02em | 400 |
| Item name / hero sub-line | 20px | 20px | 1.25 | 0.02em | 400–500 |
| Body | 19px | 17px | 1.3 | 0.03em | 400 |
| Nav, buttons (uppercase) | 16px | 16px | 1.37 | 0.04em | 400 nav, 500 link, 600 button |
| Caption | 14px | 14px | 1.45 | 0.06em | 400 |

Body text stays under 640px wide. Never use negative tracking.

### Space and shape

- Base unit 4px. Container max 1200px.
- Section padding 60px desktop, 40px mobile **[ours]**.
- 30px between image and caption, and between grid columns. 40px between grid rows. 15–20px between small elements.
- Radius: 0 for photos and cards, 1px for buttons and inputs. The back-to-top circle is the only round element.

### CSS starter

```css
:root {
  --olive: #1d0b0d;
  --forest: #103b15;
  --lemon: #f7ea48;
  --cream: #fcf9f0;
  --sage: #dbe2dc;
  --white: #ffffff;

  --font: "VenusCom", "Outfit", system-ui, sans-serif;
  --text-hero: clamp(2.875rem, 1.9rem + 4.1vw, 4.6875rem); /* 46 to 75px */
  --track-display: 0.06em;
  --track-ui: 0.04em;

  --container: 1200px;
  --section: clamp(2.5rem, 5vw, 3.75rem); /* 40 to 60px */
  --radius: 1px;
}

.on-dark  { background: var(--olive); color: var(--cream); }
.on-cream { background: var(--cream); color: var(--forest); }
```

---

## 3. Where the reference contradicts itself

| Conflict | Our rule **[ours]** |
|---|---|
| Lemon is "button fill only", yet the hero headline is lemon | Lemon has two jobs, both on dark: the primary button and one display headline per page |
| Lemon buttons are banned on cream, so cream sections have no primary button | On cream, use a Black Olive button with cream text, or a Forest Ink text link |
| Forest Ink is "never a button background", yet the back-to-top button uses it | Allowed for that one button. Give it a 1px cream outline so it shows on dark |
| Headline text sits on photos with no plate, and gradients are banned | Shoot or crop heroes with a dark, empty area behind the text. If that is impossible, darken the whole photo evenly |

---

## 4. Site map (proposed)

```mermaid
flowchart TD
  H[Home] --> M[Menu]
  H --> A[Our story]
  H --> V[Visit and contact]
  M --> I[Item detail]
  M --> O[Order]
  I --> O
  V --> O
  O --> C[Confirmation]
```

**Header, left:** Home, Menu, Our story, Visit. **Centre:** wordmark. **Right:** Order button.
The reference puts an Instagram link on the right. We move that to the footer because ordering matters more **[ours]**.

**Order** can be a built-in cart, a delivery-app link, WhatsApp or a phone call. This is the biggest open decision; see section 9.

---

## 5. Visitor flows

| Visitor | Path | Goal |
|---|---|---|
| Hungry now | Home hero → Order → Confirmation | Order in the fewest steps |
| Browsing | Home → Signature burgers → Menu → Item → Order | Let the photos sell |
| Coming in person | Home → Visit → Directions or call | Address, hours and phone on one screen |
| First-timer | Home → Our story → Menu | Build trust, then return to food |

Rules for every flow:

- **Order is always one tap away:** in the header on desktop, in a fixed bottom bar on mobile **[ours]**.
- **One lemon button per screen.** Everything else is a text link with an arrow. The fixed order bar counts, so the mobile hero drops its own button.
- **No dead ends.** Every page closes with an order or visit prompt.

---

## 6. Page flow

The rhythm is dark → cream → dark. Avoid more than two cream sections in a row.

### Home

| # | Section | Surface | Layout | Action |
|---|---|---|---|---|
| 1 | Header | Olive | About 80px tall, wordmark centred | Order |
| 2 | Hero | Olive + photo | Full-bleed burger, two-line lemon headline, 20px cream sub-line | **Order now** (lemon) |
| 3 | Signature burgers | Cream | Heading, then 3 square photos with name, description, price | Order now → (text link) |
| 4 | Featured burger | Cream | Text left, oversized photo right at about 55% | View burger → |
| 5 | Our story teaser | Olive | Short paragraph, large kitchen or ingredient photo | Read our story → |
| 6 | Visit | Cream | Address, hours, phone in plain columns with sage hairlines | Get directions → |
| 7 | Closing prompt | Olive + photo | One headline, one button | **Order now** (lemon) |
| 8 | Footer | Olive | Links, hours, social icons | |

### Menu

1. Short olive title band: `Menu`. No tall hero, because people came to read.
2. Category links that stick under the header: `[Burgers, Sides, Drinks…]`. The active one gets the 1px outline.
3. Cream section per category: 3-column photo grid.
4. Items without a photo use a plain list: name, description, price, sage hairline. Never a placeholder image.
5. Closing order prompt on olive.

### Item detail

1. Full-bleed photo.
2. Name, price, description, `[ingredients and allergens]`.
3. `[Options and extras]` as square controls.
4. Order button.
5. "Goes well with": 3 tiles.

### Our story

Olive hero → cream text at 640px → full-bleed photo → cream text → order prompt.

### Visit and contact

Address, hours and phone first. Then map, then form if one is needed. FAQ goes here as a simple accordion.

### Order and confirmation

Cream surface, one column, no hero, reduced header. The submit button is olive with cream text. The confirmation shows order number, pickup or delivery time, and phone number.

---

## 7. Components

| Component | Spec |
|---|---|
| **Primary button** | Lemon fill, olive text, 16px/600 uppercase, 12×16px padding, 1px radius. At least 44px tall **[ours]** |
| **Primary button on cream [ours]** | Olive fill, cream text, same shape |
| **Text link** | Forest on cream, cream on dark. 16px/500 uppercase, 14px arrow, 4px gap, underline on hover |
| **Active nav item** | 1px white outline, 1px radius, 5–6px side padding |
| **Food tile** | Square photo, no frame. 30px gap, name 20px, body 19px, price **[ours]**, text link |
| **Input [ours]** | 1px forest border, 1px radius, label above. Errors use an icon and text, since the palette has no red |
| **Back to top** | 40px forest circle, cream chevron, 24px from the corner. Sits above the mobile order bar |
| **Mobile menu [ours]** | Full-screen olive, 30px links, Order button at the bottom |

**States [ours]:** on hover, the lemon button turns cream with olive text; the olive button underlines its label. Keyboard focus is a 2px outline, 2px away: lemon on dark, forest on cream. Disabled is 50% opacity plus a text reason.

**Motion [ours]** (the reference defines none): keep it quiet. 150–200ms colour changes on hover, one short fade on the hero headline. No parallax, bounce or scroll-triggered reveals. Respect `prefers-reduced-motion`.

---

## 8. Photography and responsive rules

**Photos carry this design; weak photos will break it.**

- Tight crop, overhead or three-quarter angle. For burgers, prefer three-quarter or side-on so the layers show **[ours]**.
- Warm surfaces: terracotta, peach, mauve. Same light in every shot.
- No people, props clutter, cut-outs on white or generic stock.
- Shot list: 1 wide hero, 1 tall mobile hero, 1 featured burger, 1 square per menu item, 1–2 for the story.

| Width **[ours]** | Behaviour |
|---|---|
| 1024px and up | 3-column grid, split header, side-by-side featured burger |
| 640–1023px | 2-column grid, wordmark plus menu button |
| Under 640px | 1 column with edge-to-edge photos, fixed order bar, featured photo above its text |

---

## 9. What we need from the brief

1. **Ordering:** own cart, delivery app, WhatsApp, phone, or no online ordering?
2. **Menu:** items, descriptions, prices, currency, allergens.
3. **Brand:** existing logo or colours? Any that conflict with this palette need a decision.
4. **Photos:** existing, or a shoot to plan?
5. **Locations:** one or several? Address, hours, phone, social links.
6. **Language:** one or more?
7. **Font:** buy VenusCom, or use Outfit?

---

## 10. Build order and final check

**Order:** tokens and font → header, footer, buttons → Home → Menu and item → Order → Story and Visit → checks.

Before calling a page done:

- [ ] Only the six palette colours appear
- [ ] No lemon on cream, no forest text on olive
- [ ] One lemon button visible per screen
- [ ] No radius above 1px, except back-to-top
- [ ] No shadows or gradients
- [ ] Headlines tracked at 0.04–0.06em and never below 46px in the hero
- [ ] Hero text readable over the real photo at 360px and 1440px
- [ ] Works by keyboard, focus always visible
- [ ] Order reachable in one tap from every page
- [ ] No placeholder text, prices or photos left

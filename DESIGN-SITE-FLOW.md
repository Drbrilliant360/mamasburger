# Mama's Burger: Design Site Flow

How to apply the **Limón** style to the Mama's Burger site: what the style is, which pages exist, how a visitor moves through them, and how each section looks.

- **Style reference:** [Limón on Refero Styles](https://styles.refero.design/style/f1b6a7d6-1ecb-4f1c-95b0-e03323363999) (original site: limonoslo.no)
- **What this is based on:** the desktop screenshot and scroll video of the home page, plus Refero's measured type sizes. We have not seen the mobile layout or the inner pages.
- **Status:** draft, before the site brief. Pages and flow (sections 4–6) are a proposal for a burger restaurant.
- **[ours]** marks a decision of ours that is not in the reference.
- `[brackets]` mark content we still need. Do not invent it.

> **Do not follow Refero's written description of this style.** It calls the site a dark, candlelit brasserie with a near-black page and header, and bans lemon buttons on cream. The screenshots show the opposite: a bright cream site with a cream header and a lemon button in it. Where the two disagree, this file follows the screenshots.

---

## 1. The style in brief

**A sunny, fresh takeaway counter.** Cream paper, deep green ink, lemon yellow labels, colourful food on coloured backdrops.

Six things make it recognisable:

1. **Cream and green.** Cream page, green text. Black is almost absent.
2. **Lemon as a label.** Buttons, badges, social icons and the hero headline.
3. **Food on solid colour.** Bowls sit on sage, terracotta, sand, peach or lilac, with a strong natural shadow in the photo.
4. **Tilted words.** Item names and slogans lean a few degrees, some up, some down. This is where the personality comes from.
5. **Square, thin and simple.** Square corners, thin uppercase headings with open spacing, no boxes around content.
6. **Lots of air.** Wide empty margins between sections.

---

## 2. Tokens

### Core colours

| Name | Hex | Use |
|---|---|---|
| Warm Cream | `#fcf9f0` | Page, header, footer |
| Forest Ink | `#103b15` | Headings, text, links, outlines, back-to-top, footer social tiles |
| Lemon Zest | `#f7ea48` | Buttons, "Popular" badge, social tiles, headline over the hero photo |
| Sage Mist | `#dbe2dc` | Full-width background for the opening hours band |
| Black Olive | `#1d0b0d` | Small labels only |
| Pure White | `#ffffff` | Hero sub-line |

### Photo backdrops

Sampled from the screenshots, so approximate. Use them behind food only, never for buttons or text.

| Name | Hex |
|---|---|
| Sage green (hero) | `#babdac`, darkening to `#686b62` at the bottom |
| Terracotta | `#b56540` |
| Sand | `#dfceb2` |
| Peach | `#ddbda8` |
| Lilac | `#dfc6d9` |

### Contrast

WCAG AA needs 4.5 for body text and 3 for large text.

| Pair | Ratio | Verdict |
|---|---|---|
| Forest on cream | 12.0 | Use |
| Forest on lemon | 10.1 | Use for all lemon buttons |
| Forest on sage | 9.6 | Use |
| Lemon text on cream | 1.2 | Never |
| Lemon text on hero photo, lower part | 4.3 at the bottom, 2.7 halfway up | Large text, near the bottom only |
| White text on hero photo, lower part | 5.4 at the bottom, 3.4 halfway up | Large text only |

A lemon **button** on cream works because its green label is readable. Its edge is faint, though, so the label must always look clickable by itself: uppercase, with an arrow where there is room.

### Type

The original font is **VenusCom**. Use it only with a web licence. Otherwise use **Outfit**, one of the substitutes Refero suggests.

| Role | Desktop | Mobile **[ours]** | Line height | Tracking | Style |
|---|---|---|---|---|---|
| Hero headline, slogan | 68–75px | 46px | 1.0 | 0.06em | Uppercase, 400, lemon |
| Hero sub-line | 46px | 28px | 1.1 | 0.04em | Sentence case, 400, white |
| Section heading | 46px | 32px | 1.1 | 0.04em | Uppercase, 400, green |
| Tilted item name | 26px | 24px | 1.2 | 0.02em | Uppercase, 500, green |
| Body | 19–20px | 17px | 1.45 | 0.03em | 400, green |
| Card text | 16px | 16px | 1.6 | 0.04em | 400, green |
| Nav | 16px | 28px in menu | 1.37 | 0.04em | Uppercase, 500 |
| Button, link, badge | 14px | 16px | 1.45 | 0.04em | Uppercase, 500–600 |

Sizes come from Refero's measured list; matching them to each role is our reading of the screenshot.

### Space and shape

- Container 1200px. Base unit 4px.
- Between sections: 100–120px desktop, 64px mobile **[ours]**.
- About 36px between grid columns.
- Square corners everywhere, except the round back-to-top button.
- No CSS shadows on cards or buttons. Shadows belong to the food photos.

### CSS starter

```css
:root {
  --cream: #fcf9f0;
  --forest: #103b15;
  --lemon: #f7ea48;
  --sage: #dbe2dc;
  --olive: #1d0b0d;

  --tile-terracotta: #b56540;
  --tile-sand: #dfceb2;
  --tile-peach: #ddbda8;
  --tile-lilac: #dfc6d9;

  --font: "VenusCom", "Outfit", system-ui, sans-serif;
  --text-hero: clamp(2.875rem, 1.9rem + 4.1vw, 4.6875rem); /* 46 to 75px */
  --text-heading: clamp(2rem, 1.5rem + 2vw, 2.875rem);     /* 32 to 46px */

  --container: 1200px;
  --section: clamp(4rem, 9vw, 7.5rem); /* 64 to 120px */
  --tilt-up: -7deg;
  --tilt-down: 7deg;
}

body    { background: var(--cream); color: var(--forest); font-family: var(--font); }
.button { background: var(--lemon); color: var(--forest); border-radius: 0; }
.tilt-up   { display: inline-block; rotate: var(--tilt-up); }
.tilt-down { display: inline-block; rotate: var(--tilt-down); }
```

---

## 3. The reference home page, top to bottom

| # | Section | What it looks like |
|---|---|---|
| 1 | Header | Cream, about 128px tall. Nav left with a green outline on the current page, green wordmark centred, Instagram link and lemon Order button right |
| 2 | Hero | Full-width photo of several dishes from above on sage green, darker towards the bottom. Lower left: lemon name, white sub-line, lemon button with arrow. Lower right: tilted two-line slogan "FRESH / CATCH" |
| 3 | Intro | Cream. Heading and short paragraph left, large terracotta food photo right |
| 4 | Three dishes | Sand, peach and lilac photo tiles, lemon "POPULAR" badge on one. Below each: tilted name, short text, "ORDER NOW" link |
| 5 | Opening hours | Sage band. Heading, tilted location names, plain day and time rows. A tilted lemon paper bag overlaps the band's bottom edge |
| 6 | Social | Cream. Heading and one line left, three lemon icon tiles right |
| 7 | Footer | Cream, separated by a thin green line. Wordmark, green icon tiles, address, phone and email per location |

**Motion in the video:** the hero photo stays still while its text scrolls over it. Headings slide in from the left, paragraphs fade in, and tilted names swing into place.

**What we improve [ours]:**

- The nav wraps onto two lines, leaving "Contact" alone. Ours must fit on one line.
- The slogan crosses busy food and is hard to read. Ours sits on empty backdrop.
- Text is invisible until its animation runs. Ours is always visible without animation.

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

**Header:** Home, Menu, Our story, Visit on the left. Wordmark centred. Lemon Order button on the right. Instagram moves to the social section and footer, which keeps the nav on one line **[ours]**.

**Order** can be a built-in cart, a delivery-app link, WhatsApp or a phone call. This is the biggest open decision; see section 9.

---

## 5. Visitor flows

| Visitor | Path | Goal |
|---|---|---|
| Hungry now | Home hero → Order → Confirmation | Order in the fewest steps |
| Browsing | Home → Three burgers → Menu → Item → Order | Let the photos sell |
| Coming in person | Home → Opening hours → Directions or call | Hours, address and phone together |
| First-timer | Home → Our story → Menu | Build trust, then return to food |

Rules for every flow **[ours]**:

- **Order is always one tap away:** in a sticky header on desktop, in a fixed lemon bar at the bottom on mobile.
- **Lemon buttons always mean "order".** Other actions are green text links with an arrow.
- **No dead ends.** Every page closes with an order or visit prompt.

---

## 6. Page flow

### Home

Follows the reference order, adapted for burgers.

| # | Section | Background | Content | Action |
|---|---|---|---|---|
| 1 | Header | Cream | Nav, wordmark | **Order** (lemon) |
| 2 | Hero | Food photo on one solid colour | Lemon name, white sub-line, tilted `[slogan]` | **Order here →** (lemon) |
| 3 | Intro | Cream | Heading, `[short paragraph]`, terracotta photo right | Our story → |
| 4 | Three burgers | Cream | Sand, peach and lilac tiles, "Popular" badge on one, tilted names, prices | Order now → |
| 5 | Opening hours | Sage | `[Locations and hours]`, tilted `[burger bag or box]` overlapping the edge | Get directions → |
| 6 | Social | Cream | Heading, one line, lemon icon tiles | |
| 7 | Footer | Cream, green line above | Wordmark, icons, contact details per location | |

### Menu

1. Cream title: `MENU`, large. No tall hero, because people came to read.
2. Category links that stick under the header: `[Burgers, Sides, Drinks…]`. The active one gets the green outline.
3. Three-column tile grid per category. Rotate sand, peach and lilac so neighbours differ.
4. Items without a photo use a plain list: name, description, price, thin green line. Never a placeholder image.
5. Sage closing band with the order prompt.

### Item detail

1. Large photo on its tile colour left; name, price, description, `[ingredients and allergens]` right.
2. `[Options and extras]` as square controls.
3. Lemon Order button.
4. "Goes well with": 3 tiles.

### Our story

Heading and text left, photo right → full-width food photo with a tilted slogan → text → sage band with an order prompt.

### Visit and contact

Sage hours block first, one column per location. Then address, phone, map, and an FAQ accordion.

### Order and confirmation

Cream, one column, small header, no tilted text. The confirmation shows order number, pickup or delivery time, and phone number.

---

## 7. Components

| Component | Spec |
|---|---|
| **Order button** | Lemon fill, green uppercase label, square, about 45px tall with 36px side padding, optional arrow |
| **Text link** | Green uppercase label with arrow. The arrow is nearly invisible in the reference; ours is full green |
| **Current nav item** | 2px green outline, square, about 16px side padding |
| **Food tile** | Photo on solid colour, close to square. Below: tilted name, card text, price **[ours]**, link |
| **Badge** | Lemon, green uppercase text, lower left of the photo. One per row at most |
| **Tilted text** | About 7° up or down. One to three words. Never paragraphs, prices, buttons or form labels |
| **Overlap object** | One cut-out per page, tilted, crossing a section edge. Must not cover text |
| **Hours rows** | Day left, time right, no table lines |
| **Social tiles** | Square icons: green on lemon in the social section, lemon on green in the footer |
| **Back to top** | Green circle, cream chevron, thin lemon ring. Sits above the mobile order bar |
| **Input [ours]** | Cream, 1px green border, square, label above. Errors use an icon and text |
| **Mobile menu [ours]** | Full-screen cream, 28px green links, Order button at the bottom |

**States [ours]:** on hover the lemon button turns green with a lemon label, and links underline. Keyboard focus is a 2px green outline, 2px away; over the hero photo it is white.

**Motion [ours], calmer than the reference:** headings slide 16px and fade over 400ms, once. Tilted names swing from 0° to their angle. Keep the still hero photo on desktop only, since fixed backgrounds are unreliable on phones. With `prefers-reduced-motion`, nothing moves.

---

## 8. Photography and responsive rules

**Photos carry this design; weak photos will break it.**

- Food on one solid coloured backdrop, no props, no people.
- One hard light from the same side in every shot, so shadows match.
- The hero is several items from above, spread out, with empty backdrop at the lower left and right for text.
- Burgers hide their filling from above. Shoot tiles at three-quarter or side angle **[ours]**.
- Shot list: 1 wide hero, 1 tall mobile hero, 1 intro photo on terracotta, 1 per menu item, 1 cut-out bag or box.

| Width **[ours]** | Behaviour |
|---|---|
| 1024px and up | 3-column tiles, full header, text beside photo |
| 640–1023px | 2-column tiles, wordmark, menu button |
| Under 640px | 1 column, photo above text, fixed order bar, one slogan line in the hero, smaller overlap object |

---

## 9. What we need from the brief

1. **Ordering:** own cart, delivery app, WhatsApp, phone, or no online ordering?
2. **Menu:** items, descriptions, prices, currency, allergens.
3. **Brand:** existing logo or colours? Any that conflict with this palette need a decision.
4. **Slogan:** two or three short words for the tilted text.
5. **Photos:** existing, or a shoot to plan? Is there a branded bag or box?
6. **Locations:** one or several? Address, hours, phone, social links.
7. **Language:** one or more?
8. **Font:** buy VenusCom, or use Outfit?

---

## 10. Build order and final check

**Order:** tokens and font → header, footer, buttons → Home → Menu and item → Order → Story and Visit → checks.

Before calling a page done:

- [ ] Page, header and footer are cream; text is green
- [ ] Lemon text appears only over the hero photo or on green
- [ ] Lemon buttons all lead to ordering
- [ ] Tilted text is short, and there is at least one per main page (not in ordering)
- [ ] Corners are square, except back-to-top
- [ ] Neighbouring food tiles have different colours
- [ ] Nav fits on one line at 1024px
- [ ] Hero text is readable over the real photo at 360px and 1440px
- [ ] Everything is visible with animation turned off
- [ ] Works by keyboard, focus always visible
- [ ] Order is one tap away on every page
- [ ] No placeholder text, prices or photos left

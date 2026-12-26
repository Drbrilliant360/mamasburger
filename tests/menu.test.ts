import { describe, expect, it } from "vitest";
import { categories, menuItems } from "@/data/menu";
import { priceLine } from "@/lib/pricing";

/** Every price on the printed menu, typed out separately so a slip in menu.ts is caught. */
const printed: Record<string, number[]> = {
  "smash-classic": [10000, 13000, 16000],
  "smash-cheese": [11000, 14000, 17000],
  "smash-caramelized": [12000, 15000, 18000],
  "smash-mushroom": [14000, 17000, 20000],
  "smash-lamb": [12000, 15000, 18000],
  "burger-classic": [12000, 16000],
  "burger-cheese": [14000, 18000],
  "burger-caramelized": [15000, 19000],
  "burger-mushroom": [16000, 20000],
  "burger-chicken": [12000, 15000],
  "wings-crisp": [8000, 11000, 14000],
  "wings-dipped": [10000, 13000, 16000],
  fries: [3000, 5000],
  "milkshake-vanilla": [8000],
  "milkshake-chocolate": [8000],
  "milkshake-strawberry": [8000],
  juice: [5000],
  soda: [2000],
  water: [1000],
};

describe("menu", () => {
  it("has exactly the printed items", () => {
    expect(menuItems.map((i) => i.id).sort()).toEqual(Object.keys(printed).sort());
    for (const item of menuItems) expect(categories.some((c) => c.id === item.categoryId)).toBe(true);
  });

  it.each(Object.entries(printed))("%s matches the printed prices", (itemId, prices) => {
    const item = menuItems.find((i) => i.id === itemId)!;
    const sizes = item.groups.find((g) => g.min === 1)?.options ?? [];
    expect(sizes.length || 1).toBe(prices.length);
    prices.forEach((price, i) => {
      const result = priceLine({ itemId, quantity: 1, optionIds: sizes[i] ? [sizes[i].id] : [] }, menuItems);
      expect(result.ok && result.line.unitPrice).toBe(price);
    });
  });
});

describe("priceLine", () => {
  const base = { itemId: "smash-classic", quantity: 2, optionIds: ["smash-classic-size-2", "smash-classic-extra-mushroom"] };

  it("adds size, extras and quantity", () => {
    const r = priceLine(base, menuItems);
    expect(r.ok && r.line.lineTotal).toBe((13000 + 3000) * 2);
  });

  it.each([
    ["missing size", { optionIds: [] }],
    ["two sizes", { optionIds: ["smash-classic-size-1", "smash-classic-size-2"] }],
    ["another item's option", { optionIds: ["fries-size-1"] }],
    ["repeated option", { optionIds: ["smash-classic-size-1", "smash-classic-size-1"] }],
    ["zero", { quantity: 0 }],
    ["negative", { quantity: -1 }],
    ["fraction", { quantity: 1.5 }],
    ["too many", { quantity: 21 }],
    ["unknown item", { itemId: "free-burger" }],
  ])("rejects %s", (_name, change) => {
    expect(priceLine({ ...base, ...change }, menuItems).ok).toBe(false);
  });
});

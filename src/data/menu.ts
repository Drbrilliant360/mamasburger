import type { Category, MenuItem, OptionGroup } from "@/lib/types";

/** Transcribed from the restaurant's printed menu (menu_2_prices.jpg). */

export const categories: Category[] = [
  { id: "smash", name: "Smash burgers", note: "Single, double or triple" },
  { id: "burgers", name: "Burgers", note: "Single or double" },
  { id: "starters", name: "Wings & fries" },
  { id: "milkshakes", name: "Milkshakes" },
  { id: "drinks", name: "Drinks" },
];

const size = (id: string, name: string, labels: string[], prices: number[]): OptionGroup => ({
  id: `${id}-size`,
  name,
  min: 1,
  max: 1,
  options: labels.map((label, i) => ({
    id: `${id}-size-${i + 1}`,
    name: label,
    price: prices[i]! - prices[0]!,
  })),
});

const extras = (id: string): OptionGroup => ({
  id: `${id}-extras`,
  name: "Extras",
  min: 0,
  max: 4,
  options: [
    { id: `${id}-extra-mushroom`, name: "Mushroom sauce", price: 3000 },
    { id: `${id}-extra-onion`, name: "Caramelized onion", price: 2500 },
    { id: `${id}-extra-pickle`, name: "Pickle", price: 0 },
    { id: `${id}-extra-jalapeno`, name: "Jalapeño", price: 0 },
  ],
});

const FILLING = "Lettuce, tomato, onion, sauce";

const burger = (
  categoryId: "smash" | "burgers",
  id: string,
  name: string,
  prices: number[],
  popular = false,
): MenuItem => ({
  id,
  categoryId,
  name,
  description: FILLING,
  basePrice: prices[0]!,
  popular,
  groups: [size(id, "Size", ["Single", "Double", "Triple"].slice(0, prices.length), prices), extras(id)],
});

const simple = (categoryId: string, id: string, name: string, basePrice: number, description = ""): MenuItem => ({
  id,
  categoryId,
  name,
  description,
  basePrice,
  groups: [],
});

const wings = (id: string, name: string, prices: number[]): MenuItem => ({
  ...simple("starters", id, name, prices[0]!),
  groups: [size(id, "How many?", ["4 pieces", "6 pieces", "8 pieces"], prices)],
});

export const menuItems: MenuItem[] = [
  burger("smash", "smash-classic", "Beef Classic Smash", [10000, 13000, 16000]),
  burger("smash", "smash-cheese", "Beef Cheese Smash", [11000, 14000, 17000]),
  burger("smash", "smash-caramelized", "Beef Caramelized Smash", [12000, 15000, 18000]),
  burger("smash", "smash-mushroom", "Beef Mushroom Smash", [14000, 17000, 20000]),
  {
    ...burger("smash", "smash-lamb", "Lamb Smash", [12000, 15000, 18000]),
    // The photo is a stand-in. Once smash-lamb.webp is our own photo, drop the last sentence.
    description: "Lamb patty, lettuce, tomato, onion, sauce. Photo shows a similar burger.",
  },

  burger("burgers", "burger-classic", "Beef Classic Burger", [12000, 16000]),
  burger("burgers", "burger-cheese", "Beef Cheese Burger", [14000, 18000]),
  burger("burgers", "burger-caramelized", "Beef Caramelized Burger", [15000, 19000]),
  burger("burgers", "burger-mushroom", "Beef Mushroom Burger", [16000, 20000]),
  burger("burgers", "burger-chicken", "Chicken Burger", [12000, 15000]),

  wings("wings-crisp", "Crispy Wings", [8000, 11000, 14000]),
  wings("wings-dipped", "Sauce-Dipped Wings", [10000, 13000, 16000]),
  {
    ...simple("starters", "fries", "Fries", 3000),
    groups: [size("fries", "Size", ["Regular", "Large"], [3000, 5000])],
  },

  simple("milkshakes", "milkshake-vanilla", "Vanilla Milkshake", 8000),
  simple("milkshakes", "milkshake-chocolate", "Chocolate Milkshake", 8000),
  simple("milkshakes", "milkshake-strawberry", "Strawberry Milkshake", 8000),

  simple("drinks", "juice", "Fresh Juice", 5000),
  simple("drinks", "soda", "Soda", 2000),
  simple("drinks", "water", "Water", 1000),
];

import { statSync } from "node:fs";
import { join } from "node:path";
import { menuItems } from "@/data/menu";

/** Photo address for each item that has one, checked on disk so the page never asks for a missing file. */
export function itemImages(): Record<string, string> {
  const found: Record<string, string> = {};
  for (const item of menuItems) {
    const src = item.image ?? `/images/${item.id}.webp`;
    const file = statSync(join(process.cwd(), "public", src), { throwIfNoEntry: false });
    if (file && file.size > 0) found[item.id] = src;
  }
  return found;
}

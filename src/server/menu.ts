import { createHash } from "node:crypto";
import { categories, menuItems } from "@/data/menu";
import type { MenuResponse } from "@/lib/types";
import type { Db } from "./db";
import { openStatus } from "./hours";
import { Problem } from "./http";

export function soldOutIds(db: Db): Set<string> {
  return new Set(db.prepare<[], string>("SELECT item_id FROM sold_out_items").pluck().all());
}

/** Safe to call from a server component too: `getMenu(getDb())`. */
export function getMenu(db: Db, now = new Date()): MenuResponse {
  const soldOut = soldOutIds(db);
  return {
    categories,
    items: menuItems.map((item) => ({ ...item, soldOut: soldOut.has(item.id) })),
    status: openStatus(now),
  };
}

export function setSoldOut(db: Db, itemId: string, soldOut: boolean, now = Date.now()): void {
  if (!menuItems.some((item) => item.id === itemId)) {
    throw new Problem(404, "NOT_FOUND", "This item is not on the menu.");
  }
  if (soldOut) {
    db.prepare("INSERT OR IGNORE INTO sold_out_items (item_id, created_at) VALUES (?, ?)").run(itemId, now);
  } else {
    db.prepare("DELETE FROM sold_out_items WHERE item_id = ?").run(itemId);
  }
}

/** Always revalidated, so sold-out items and hours are never stale, but unchanged menus cost almost no data. */
export function menuResponse(request: Request, menu: MenuResponse): Response {
  const body = JSON.stringify(menu);
  const etag = `W/"${createHash("sha256").update(body).digest("base64url").slice(0, 22)}"`;
  const headers = { "Cache-Control": "public, no-cache", ETag: etag };
  const known = request.headers.get("if-none-match")?.split(",").map((t) => t.trim());
  if (known?.includes(etag)) return new Response(null, { status: 304, headers });
  return new Response(body, { headers: { ...headers, "Content-Type": "application/json" } });
}

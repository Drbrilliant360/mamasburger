import { getDb } from "@/server/db";
import { invalid, json, route } from "@/server/http";
import { listOrders } from "@/server/orders";
import { requireStaff } from "@/server/staff-auth";

export const dynamic = "force-dynamic";

export const GET = route((request) => {
  const db = getDb();
  requireStaff(db, request);
  const view = new URL(request.url).searchParams.get("view") ?? "active";
  if (view !== "active" && view !== "done") throw invalid("Choose active or done orders.");
  return json({ orders: listOrders(db, view) });
});

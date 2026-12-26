import { getDb } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { setSoldOut } from "@/server/menu";
import { requireStaff } from "@/server/staff-auth";
import { parseSoldOut } from "@/server/validation";

export const PATCH = route<{ id: string }>(async (request, { id }) => {
  const db = getDb();
  requireStaff(db, request);
  const { soldOut } = parseSoldOut(await readJson(request));
  setSoldOut(db, id, soldOut);
  return json({ ok: true });
});

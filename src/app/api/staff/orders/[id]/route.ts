import { getDb } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { setStatus } from "@/server/orders";
import { requireStaff } from "@/server/staff-auth";
import { parseStatus } from "@/server/validation";

export const PATCH = route<{ id: string }>(async (request, { id }) => {
  const db = getDb();
  requireStaff(db, request);
  const { status } = parseStatus(await readJson(request));
  return json(setStatus(db, id, status));
});

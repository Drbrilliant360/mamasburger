import { getDb } from "@/server/db";
import { assertNoForm, json, route } from "@/server/http";
import { clearedCookie, logOut } from "@/server/staff-auth";

export const POST = route((request) => {
  assertNoForm(request);
  logOut(getDb(), request);
  return json({ ok: true }, 200, { "Set-Cookie": clearedCookie() });
});

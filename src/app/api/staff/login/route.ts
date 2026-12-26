import { getDb } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { clearClient, hitClient, limits } from "@/server/rate-limit";
import { logIn } from "@/server/staff-auth";
import { parseLogin } from "@/server/validation";

export const POST = route(async (request) => {
  // Counted before the password check, so sending many at once does not get around the limit.
  hitClient(limits.login, request);
  const { password } = parseLogin(await readJson(request, 2048));
  const cookie = await logIn(getDb(), request, password);
  clearClient(limits.login, request);
  return json({ ok: true }, 200, { "Set-Cookie": cookie });
});

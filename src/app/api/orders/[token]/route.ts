import { getDb } from "@/server/db";
import { json, route } from "@/server/http";
import { getPublicOrder } from "@/server/orders";
import { hitClient, limits } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export const GET = route<{ token: string }>((request, { token }) => {
  hitClient(limits.lookup, request);
  return json(getPublicOrder(getDb(), token));
});

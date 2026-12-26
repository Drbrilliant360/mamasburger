import { getDb } from "@/server/db";
import { json, readJson, route } from "@/server/http";
import { createOrder } from "@/server/orders";
import { hitClient, limits } from "@/server/rate-limit";
import { parseIdempotencyKey, parseOrder } from "@/server/validation";

export const POST = route(async (request) => {
  hitClient(limits.createOrder, request);
  const input = parseOrder(await readJson(request));
  const key = parseIdempotencyKey(request.headers.get("idempotency-key"));
  const { created, result } = createOrder(getDb(), input, key, request);
  return json(result, created ? 201 : 200);
});

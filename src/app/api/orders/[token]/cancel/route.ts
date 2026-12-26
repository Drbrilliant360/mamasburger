import { getDb } from "@/server/db";
import { assertNoForm, json, route } from "@/server/http";
import { cancelByCustomer } from "@/server/orders";
import { hitClient, limits } from "@/server/rate-limit";

export const POST = route<{ token: string }>((request, { token }) => {
  hitClient(limits.cancel, request);
  assertNoForm(request);
  return json(cancelByCustomer(getDb(), token));
});

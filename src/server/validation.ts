import { z } from "zod";
import type { CreateOrderInput } from "@/lib/types";
import { invalid } from "./http";

export const MAX_LINES = 30;
export const textLimits = { name: 80, area: 100, addressDetails: 300, note: 500, lineNote: 200 } as const;

/** Something a person can see: not a space, an invisible character, a lone accent or the blank Braille pattern. */
const VISIBLE = /[^\s\p{C}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u;

/**
 * Removes control characters, text-direction overrides and broken surrogates, then tidies spaces.
 * Text with nothing visible in it counts as empty.
 */
export function cleanText(value: string, multiline = false): string {
  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{Cc}\n\t]/gu, "")
    .replace(/[\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]|\p{Cs}/gu, "");
  const tidy = multiline
    ? text.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n")
    : text.replace(/\s+/g, " ");
  return VISIBLE.test(tidy) ? tidy.trim() : "";
}

/** Tanzanian mobile numbers in any common form, as +255XXXXXXXXX. Null when it is not one. */
export function normalisePhone(value: string): string | null {
  // Numbers pasted from a contacts app often carry invisible formatting characters.
  const compact = value.replace(/[\s\p{Cf}().\-\u2010-\u2015]/gu, "");
  const match = /^(?:(?:\+|00)?2550?|0)?([67][0-9]{8})$/.exec(compact);
  return match ? `+255${match[1]}` : null;
}

const required = (message: string, max: number, min = 1) =>
  z
    .string({ error: message })
    .transform((v) => cleanText(v))
    .pipe(z.string().min(min, { error: message }).max(max, { error: `Keep this under ${max} characters.` }));

const optional = (max: number, multiline: boolean) =>
  z
    .string({ error: "This must be text." })
    .transform((v) => cleanText(v, multiline))
    .pipe(z.string().max(max, { error: `Keep this under ${max} characters.` }))
    .transform((v) => v || undefined)
    .optional();

const id = z.string().min(1).max(80);

const orderSchema = z.strictObject({
  type: z.enum(["delivery", "takeaway"], { error: "Choose delivery or takeaway." }),
  payment: z.enum(["cash"], { error: "Choose how to pay." }),
  name: required("Enter your name.", textLimits.name, 2),
  phone: z.string({ error: "Enter your phone number." }).transform((value, ctx) => {
    const phone = normalisePhone(value);
    if (phone) return phone;
    ctx.addIssue({
      code: "custom",
      message: value.trim() ? "Enter a Tanzanian mobile number, like 0712 345 678." : "Enter your phone number.",
    });
    return z.NEVER;
  }),
  area: optional(textLimits.area, false),
  addressDetails: optional(textLimits.addressDetails, true),
  note: optional(textLimits.note, true),
  lines: z
    .array(
      z.strictObject({
        itemId: id,
        // The range is checked by priceLine, with the same message the browser shows.
        quantity: z.number(),
        optionIds: z.array(id).max(20),
        note: optional(textLimits.lineNote, false),
      }),
      { error: "Your order is empty." },
    )
    .min(1, { error: "Your order is empty." })
    .max(MAX_LINES, { error: `An order can have up to ${MAX_LINES} different items.` }),
  expectedTotal: z.number().int().nonnegative(),
});

export function parseOrder(raw: unknown): CreateOrderInput {
  const result = orderSchema.safeParse(raw);
  const fields: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) {
    const [field, ...rest] = issue.path;
    if (typeof field !== "string") continue;
    fields[field] ??= rest.length ? "Something in your order needs another look." : issue.message;
  }
  // Checked here so it is reported together with the other fields, not after they are fixed.
  const { type, area } = (raw ?? {}) as { type?: unknown; area?: unknown };
  if (type === "delivery" && (area === undefined || (typeof area === "string" && !cleanText(area)))) {
    fields.area = "Tell us your area so we can deliver.";
  }
  if (Object.keys(fields).length) throw invalid("Please check your details and try again.", fields);
  if (!result.success) throw invalid("We couldn't read this order. Please refresh the page and try again.");

  const input = result.data;
  // No reason to keep an address for a pickup.
  return input.type === "takeaway" ? { ...input, area: undefined, addressDetails: undefined } : input;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseIdempotencyKey(value: string | null): string {
  if (!value || !UUID.test(value)) throw invalid("We couldn't read this order. Please refresh the page and try again.");
  return value.toLowerCase();
}

function parse<T>(schema: z.ZodType<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) throw invalid("We couldn't read this request. Please try again.");
  return result.data;
}

export const parseLogin = (raw: unknown) => parse(z.strictObject({ password: z.string().min(1).max(200) }), raw);
export const parseSoldOut = (raw: unknown) => parse(z.strictObject({ soldOut: z.boolean() }), raw);
export const parseStatus = (raw: unknown) =>
  parse(
    z.strictObject({
      status: z.enum(["placed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"]),
    }),
    raw,
  );

import { normalisePhone } from "@/lib/phone";
import type { OrderType } from "@/lib/types";
import { readStored, removeStored, writeStored } from "@/features/shared/storage";

export interface Details {
  name: string;
  phone: string;
  area: string;
  addressDetails: string;
  note: string;
}

export type DetailName = keyof Details;
export type Errors = Partial<Record<DetailName, string>>;

/** In the order they appear on the page. */
export const detailNames: DetailName[] = ["name", "phone", "area", "addressDetails", "note"];

const KEY = "bmb:customer:v1";
const empty: Details = { name: "", phone: "", area: "", addressDetails: "", note: "" };

export function loadDetails(): { details: Details; remembered: boolean } {
  const value = readStored(KEY) as Partial<Record<DetailName, unknown>> | null;
  if (typeof value !== "object" || value === null) return { details: empty, remembered: false };
  const text = (key: DetailName) => (typeof value[key] === "string" ? (value[key] as string).slice(0, 300) : "");
  return {
    details: { ...empty, name: text("name"), phone: text("phone"), area: text("area"), addressDetails: text("addressDetails") },
    remembered: true,
  };
}

/** What was typed so far, so a look back at the menu loses nothing. Gone when the tab closes or the order is placed. */
const DRAFT = "bmb:checkout-draft:v1";

export function loadDraft(): Details | null {
  const value = readStored(DRAFT, "session") as Partial<Record<DetailName, unknown>> | null;
  if (typeof value !== "object" || value === null) return null;
  return Object.fromEntries(detailNames.map((n) => [n, typeof value[n] === "string" ? value[n] : ""])) as unknown as Details;
}
export const saveDraft = (details: Details) => writeStored(DRAFT, details, "session");
export const forgetDraft = () => removeStored(DRAFT, "session");

export const saveDetails = ({ name, phone, area, addressDetails }: Details) => writeStored(KEY, { name, phone, area, addressDetails });
export const forgetDetails = () => removeStored(KEY);

const EXAMPLE = "Use a Tanzanian mobile number, like 0712 345 678.";

/** Says what is wrong with a number the kitchen could not call. */
function phoneProblem(phone: string): string {
  if (/\p{L}/u.test(phone)) return `Use numbers only. ${EXAMPLE}`;
  const digits = phone.replace(/\D/g, "").replace(/^(00)?255/, "").replace(/^0/, "");
  if (digits.length < 9) return `This number is too short. ${EXAMPLE}`;
  if (digits.length > 9) return `This number is too long. ${EXAMPLE}`;
  return `Check this number. ${EXAMPLE}`;
}

/** Quick checks for the customer. The server has the final word. */
export function checkDetails(details: Details, type: OrderType): Errors {
  const errors: Errors = {};
  if (details.name.trim().length < 2) errors.name = "Enter your name.";
  if (!details.phone.trim()) errors.phone = "Enter your phone number.";
  else if (!normalisePhone(details.phone)) errors.phone = phoneProblem(details.phone);
  if (type === "delivery") {
    if (!details.area.trim()) errors.area = "Enter your area.";
    if (!details.addressDetails.trim()) errors.addressDetails = "Tell the rider how to find you.";
  }
  return errors;
}

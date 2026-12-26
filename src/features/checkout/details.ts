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

export const saveDetails = ({ name, phone, area, addressDetails }: Details) => writeStored(KEY, { name, phone, area, addressDetails });
export const forgetDetails = () => removeStored(KEY);

/** Quick checks for the customer. The server has the final word. */
export function checkDetails(details: Details, type: OrderType): Errors {
  const errors: Errors = {};
  if (details.name.trim().length < 2) errors.name = "Enter your name.";
  const digits = details.phone.replace(/\D/g, "").length;
  if (digits === 0) errors.phone = "Enter your phone number.";
  else if (digits < 9 || digits > 15) errors.phone = "Check your phone number, for example 0712 345 678.";
  if (type === "delivery") {
    if (!details.area.trim()) errors.area = "Enter your area.";
    if (!details.addressDetails.trim()) errors.addressDetails = "Tell the rider how to find you.";
  }
  return errors;
}

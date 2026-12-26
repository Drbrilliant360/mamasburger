import { describe, expect, it } from "vitest";
import { checkDetails, type Details } from "@/features/checkout/details";
import { normalisePhone } from "@/server/validation";

const good: Details = { name: "Asha", phone: "0712 345 678", area: "Mikocheni", addressDetails: "Blue gate", note: "" };
const phone = (value: string) => checkDetails({ ...good, phone: value }, "takeaway").phone;

describe("checkout form", () => {
  it("accepts good details", () => expect(checkDetails(good, "delivery")).toEqual({}));

  it("asks for an address only for delivery", () => {
    const empty = { ...good, area: " ", addressDetails: "" };
    expect(Object.keys(checkDetails(empty, "delivery"))).toEqual(["area", "addressDetails"]);
    expect(checkDetails(empty, "takeaway")).toEqual({});
  });

  it("says what is wrong with a phone number", () => {
    expect(phone("")).toBe("Enter your phone number.");
    expect(phone("0712 345")).toMatch(/too short/);
    expect(phone("+255 712 345 67")).toMatch(/too short/);
    expect(phone("0712 345 6789")).toMatch(/too long/);
    expect(phone("call me")).toMatch(/numbers only/);
    expect(phone("0222 345 678")).toMatch(/Check this number/);
  });

  it("agrees with the server on every number", () => {
    for (const n of ["0712345678", "+255712345678", "255 612 345 678", "712345678", "0222345678", "123456789012", "0712-345-678"])
      expect(phone(n) === undefined).toBe(normalisePhone(n) !== null);
  });
});

import { describe, expect, it } from "vitest";
import { cleanText, normalisePhone, parseIdempotencyKey, parseOrder } from "@/server/validation";
import { Problem } from "@/server/http";
import { orderInput } from "./helpers";

const problem = (run: () => unknown): Problem => {
  try {
    run();
  } catch (error) {
    if (error instanceof Problem) return error;
    throw error;
  }
  throw new Error("Expected a problem");
};

describe("phones", () => {
  it.each([
    "0712345678", "0712 345 678", "0712-345-678", "255712345678", "+255712345678", "+255 712 345 678",
    "00255712345678", "712345678", "+255 (0) 712 345 678", "\u202a+255 712 345 678\u202c", " 0712\u00a0345\u00a0678 ",
  ])("accepts %j", (value) => expect(normalisePhone(value)).toBe("+255712345678"));
  it("accepts 06 numbers", () => expect(normalisePhone("0621 000 111")).toBe("+255621000111"));
  it.each([
    "", "071234567", "07123456789", "0222123456", "0812345678", "+254712345678", "+447700900123",
    "0712345678 or 0713345678", "call me", "٠٧١٢٣٤٥٦٧٨", "0712345678;DROP",
  ])("refuses %j", (value) => expect(normalisePhone(value)).toBeNull());
});

describe("text", () => {
  it("removes control characters and direction overrides", () => {
    expect(cleanText("  A\u0000s\u001bha\u202e \n\t Mwinyi\ud800 ")).toBe("Asha Mwinyi");
  });
  it("keeps line breaks only where asked, and real names and emoji", () => {
    expect(cleanText("a \r\n\n\n\n b", true)).toBe("a\n\nb");
    expect(cleanText("Zoë Ng'ombe 👩‍🍳")).toBe("Zoë Ng'ombe 👩‍🍳");
  });
});

describe("orders", () => {
  it.each(["\u200b\u200b", "\u2060\u2060", "\u00ad\u00ad", "\u3164\u3164", "\u2800\u2800", "\u061c\u061c", "\u200d\u200d", "\u0301\u0301"])(
    "refuses a name and area nobody can see: %j",
    (blank) => {
      const p = problem(() => parseOrder(orderInput({ name: blank, area: blank })));
      expect(Object.keys(p.fields!).sort()).toEqual(["area", "name"]);
    },
  );

  it("normalises, and drops empty optional text", () => {
    const order = parseOrder(orderInput({ name: "  Asha  ", note: "  ", addressDetails: "" }));
    expect(order).toMatchObject({ name: "Asha", phone: "+255712345678" });
    expect(order.note).toBeUndefined();
    expect(order.addressDetails).toBeUndefined();
  });

  it("reports every wrong field at once", () => {
    const { area: _, ...rest } = orderInput({ name: " ", phone: "123", note: "x".repeat(501), addressDetails: "x".repeat(301) });
    const p = problem(() => parseOrder(rest));
    expect(p).toMatchObject({ status: 400, code: "INVALID" });
    expect(Object.keys(p.fields!).sort()).toEqual(["addressDetails", "area", "name", "note", "phone"]);
  });

  it("needs an area for delivery only, and keeps no address for takeaway", () => {
    expect(problem(() => parseOrder(orderInput({ area: " \u0000 " }))).fields).toHaveProperty("area");
    expect(parseOrder(orderInput({ type: "takeaway" })).area).toBeUndefined();
    expect(parseOrder(orderInput({ type: "takeaway", area: undefined })).addressDetails).toBeUndefined();
  });

  it("refuses unknown keys everywhere", () => {
    expect(problem(() => parseOrder({ ...orderInput(), total: 1 })).code).toBe("INVALID");
    const [line] = orderInput().lines;
    expect(problem(() => parseOrder({ ...orderInput(), lines: [{ ...line, unitPrice: 1 }] })).code).toBe("INVALID");
  });

  it.each([
    ["no lines", { lines: [] }],
    ["31 lines", { lines: Array(31).fill({ itemId: "water", quantity: 1, optionIds: [] }) }],
    ["quantity as text", { lines: [{ itemId: "water", quantity: "1", optionIds: [] }] }],
    ["a long line note", { lines: [{ itemId: "water", quantity: 1, optionIds: [], note: "x".repeat(201) }] }],
    ["an unknown type", { type: "dine-in" }],
    ["an unknown payment", { payment: "card" }],
    ["a fractional total", { expectedTotal: 1.5 }],
    ["a long name", { name: "x".repeat(81) }],
  ])("refuses %s", (_, over) => {
    expect(problem(() => parseOrder({ ...orderInput(), ...over })).code).toBe("INVALID");
  });
  it.each([null, [], "text", 5])("refuses %j as a body", (raw) => {
    expect(problem(() => parseOrder(raw)).code).toBe("INVALID");
  });
});

it("needs a real UUID as the key", () => {
  expect(parseIdempotencyKey("3F2504E0-4F89-41D3-9A0C-0305E82C3301")).toBe("3f2504e0-4f89-41d3-9a0c-0305e82c3301");
  for (const bad of [null, "", "abc", "00000000-0000-0000-0000-000000000000"]) {
    expect(problem(() => parseIdempotencyKey(bad)).code).toBe("INVALID");
  }
});

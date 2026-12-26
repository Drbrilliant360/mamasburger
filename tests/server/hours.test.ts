import { afterEach, describe, expect, it, vi } from "vitest";
import { business } from "@/data/business";
import { openStatus } from "@/server/hours";
import { dar } from "./helpers";

// 20 and 27 December 2026 are Sundays.
const SUNDAY = "2026-12-27";
const dayOf = (weekday: number) => `2026-12-${20 + weekday}`;
const clock = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  return m % 1440 === 0 ? "midnight" : `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** A moment on the given weekday, counted from its midnight in Dar es Salaam. */
const at = (weekday: number, minutes: number, seconds = 0) =>
  new Date(dar(dayOf(weekday), "00:00:00").getTime() + (minutes * 60 + seconds) * 1000);

afterEach(() => vi.unstubAllEnvs());

describe("the hours in business.ts", () => {
  business.hours.forEach((slot, weekday) => {
    if (!slot) {
      it(`${NAMES[weekday]} is closed all day`, () => {
        for (const minutes of [0, 30, 12 * 60, 1439]) expect(openStatus(at(weekday, minutes)).open).toBe(false);
      });
      return;
    }
    it(`${NAMES[weekday]} opens and closes on the exact second`, () => {
      expect(openStatus(at(weekday, slot.open, -1))).toEqual({ open: false, label: `Closed. Opens today ${clock(slot.open)}` });
      expect(openStatus(at(weekday, slot.open))).toEqual({ open: true, label: `Open until ${clock(slot.close)}` });
      expect(openStatus(at(weekday, slot.close, -1)).open).toBe(true);
      expect(openStatus(at(weekday, slot.close)).open).toBe(false);
    });
  });

  it("never says 24:00", () => {
    for (let hour = 0; hour < 24 * 7; hour++) expect(openStatus(at(0, hour * 60)).label).not.toMatch(/24:|\b0:/);
  });

  it("goes from Saturday night into closed Sunday", () => {
    const monday = `Closed. Opens Monday ${clock(business.hours[1]!.open)}`;
    expect(openStatus(dar("2027-01-02", "23:59:59"))).toEqual({ open: true, label: "Open until midnight" });
    expect(openStatus(dar("2027-01-03", "00:00:00"))).toEqual({ open: false, label: monday });
    expect(openStatus(dar(SUNDAY, "13:00:00"))).toEqual({ open: false, label: monday });
    expect(openStatus(dar(SUNDAY, "23:59:59"))).toEqual({ open: false, label: monday });
  });

  it("says it opens later today at 00:30 on a weekday", () => {
    const today = `Closed. Opens today ${clock(business.hours[2]!.open)}`;
    expect(openStatus(dar("2026-12-29", "00:00:00"))).toEqual({ open: false, label: today });
    expect(openStatus(dar("2026-12-29", "00:30:00"))).toEqual({ open: false, label: today });
  });
});

describe("other schedules", () => {
  const only = (weekday: number, open: number, close: number) =>
    NAMES.map((_, i) => (i === weekday ? { open, close } : null));

  it("supports closing after midnight, minutes, and one day a week", () => {
    const hours = only(6, 17 * 60 + 30, 25 * 60 + 15);
    expect(openStatus(dar("2027-01-03", "01:14:59"), hours)).toEqual({ open: true, label: "Open until 1:15 AM" });
    expect(openStatus(dar("2027-01-03", "01:15:00"), hours)).toEqual({ open: false, label: "Closed. Opens Saturday 5:30 PM" });
  });
  it("copes with no opening hours at all", () => {
    expect(openStatus(dar(SUNDAY, "12:00:00"), NAMES.map(() => null))).toEqual({ open: false, label: "Closed" });
  });
  it("does not depend on the server's time zone", () => {
    for (const zone of ["UTC", "Pacific/Auckland", "America/Los_Angeles"]) {
      vi.stubEnv("TZ", zone);
      expect(openStatus(dar("2027-01-02", "23:59:59")).open).toBe(true);
      expect(openStatus(dar("2027-01-03", "00:00:00")).open).toBe(false);
    }
  });
});

it("ORDERS_IGNORE_HOURS works in development and never in production", () => {
  vi.stubEnv("ORDERS_IGNORE_HOURS", "1");
  expect(openStatus(dar(SUNDAY, "12:00:00")).open).toBe(true);
  vi.stubEnv("NODE_ENV", "production");
  expect(openStatus(dar(SUNDAY, "12:00:00")).open).toBe(false);
});

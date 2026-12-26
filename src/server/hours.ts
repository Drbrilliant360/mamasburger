import { business } from "@/data/business";
import type { OpenStatus } from "@/lib/types";

type Hours = readonly ({ open: number; close: number } | null)[];

const DAY = 24 * 60;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Weekday and minutes since midnight on the restaurant's clock, whatever the server's own time zone. */
function localTime(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { day: DAYS.indexOf(get("weekday")), minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

function clock(minutes: number): string {
  const m = minutes % DAY;
  if (m === 0) return "midnight";
  const hour = Math.floor(m / 60);
  return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

const ignoreHours = () => process.env.ORDERS_IGNORE_HOURS === "1" && process.env.NODE_ENV !== "production";

/** Open from the opening minute up to, but not including, the closing minute. */
export function openStatus(
  now: Date = new Date(),
  hours: Hours = business.hours,
  timeZone: string = business.timeZone,
): OpenStatus {
  if (ignoreHours()) return { open: true, label: "Open (test mode)" };

  const { day, minute } = localTime(now, timeZone);
  const today = hours[day];
  if (today && minute >= today.open && minute < today.close) {
    return { open: true, label: `Open until ${clock(today.close)}` };
  }
  // Closing at midnight is 24 * 60. Later than that is written as more, such as 25 * 60 for 1:00 AM.
  const yesterday = hours[(day + 6) % 7];
  if (yesterday && minute + DAY < yesterday.close) {
    return { open: true, label: `Open until ${clock(yesterday.close)}` };
  }

  if (today && minute < today.open) return { open: false, label: `Closed. Opens today ${clock(today.open)}` };
  for (let ahead = 1; ahead <= 7; ahead++) {
    const next = (day + ahead) % 7;
    const slot = hours[next];
    if (slot) return { open: false, label: `Closed. Opens ${DAYS[next]} ${clock(slot.open)}` };
  }
  return { open: false, label: "Closed" };
}

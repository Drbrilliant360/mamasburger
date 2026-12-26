import { business } from "@/data/business";

export const whatsappLink = (digits: string, message: string) => `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

/** wa.me needs the full number with country code and no other characters. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return digits.startsWith("0") ? `255${digits.slice(1)}` : digits;
}

export const restaurantWhatsapp = (message: string) => whatsappLink(business.whatsapp, message);

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function clock(minutes: number): string {
  if (minutes % 1440 === 0) return "midnight";
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

/** Week starting Monday, with neighbouring days that share the same hours joined. */
export function hoursRows(): { days: string; time: string }[] {
  const rows: { first: string; last: string; time: string }[] = [];
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const hours = business.hours[day];
    const time = hours ? `${clock(hours.open)} to ${clock(hours.close)}` : "Closed";
    const previous = rows.at(-1);
    if (previous?.time === time) previous.last = days[day]!;
    else rows.push({ first: days[day]!, last: days[day]!, time });
  }
  return rows.map((r) => ({ days: r.first === r.last ? r.first : `${r.first} to ${r.last}`, time: r.time }));
}

const two = (n: number) => String(n).padStart(2, "0");

/** schema.org has no 24:00, so a midnight close is written as 23:59. */
const schemaTime = (minutes: number) => (minutes === 1440 ? "23:59" : `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`);

export const schemaHours = () =>
  business.hours.flatMap((hours, day) =>
    hours
      ? [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: `https://schema.org/${days[day]}`,
            opens: schemaTime(hours.open),
            closes: schemaTime(hours.close),
          },
        ]
      : [],
  );

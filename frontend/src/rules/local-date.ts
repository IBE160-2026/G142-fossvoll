// The calendar date in a time zone. Pure: no React, no Dexie, no network.

/**
 * The local calendar date (YYYY-MM-DD) of an instant in an IANA time zone, e.g.
 * 2026-12-09T23:30Z in Europe/Oslo is "2026-12-10".
 */
export function localDate(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

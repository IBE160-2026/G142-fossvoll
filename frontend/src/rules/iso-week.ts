// ISO Weeks (Mon–Sun) as sortable text keys. Pure: no React, no Dexie, no network.

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The ISO Week of a local calendar date (YYYY-MM-DD) as `YYYY-Www`, e.g. "2026-12-13" is
 * "2026-W50". The year is the ISO year (2026-01-01 is "2026-W01", 2027-01-01 is "2026-W53"),
 * and the key sorts as text.
 */
export function isoWeek(localDate: string): string {
  const match = LOCAL_DATE.exec(localDate);
  if (!match) throw new RangeError(`Not a local date: ${localDate}`);
  const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  // The week belongs to the year of its Thursday.
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const year = day.getUTCFullYear();
  const dayOfYear = Math.round((day.getTime() - Date.UTC(year, 0, 1)) / 86_400_000);
  const week = Math.floor(dayOfYear / 7) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}

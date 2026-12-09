// The Hjem window sky follows local time. It never signals Mood.

export type Sky = "day" | "evening" | "night";

/** Day 07:00–17:59, evening 18:00–20:59, night 21:00–06:59, in the device's local time. */
export function skyAt(date: Date): Sky {
  const hour = date.getHours();
  if (hour >= 7 && hour < 18) return "day";
  if (hour >= 18 && hour < 21) return "evening";
  return "night";
}

/**
 * The `updatedAt` for a write to an editable record: `max(now, prev + 1 ms)` as UTC ISO.
 * Strictly increasing per record, even for two writes in the same millisecond or when the
 * device clock went backwards.
 */
export function stampEditable(prev?: string | null, now: number = Date.now()): string {
  const prevMs = prev ? Date.parse(prev) : Number.NaN;
  const ms = Number.isNaN(prevMs) ? now : Math.max(now, prevMs + 1);
  return new Date(ms).toISOString();
}

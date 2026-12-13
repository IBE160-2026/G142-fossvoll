import type { BuddyLine, BuddyLineCategory } from "@/content";

/**
 * Buddy's line for a category: with the User's name filled in when there is one, else the
 * variant without it. `undefined` when the category has no line.
 */
export function buddyLine(
  lines: readonly BuddyLine[],
  category: BuddyLineCategory,
  name?: string,
): string | undefined {
  const line = lines.find((l) => l.category === category);
  if (!line) return undefined;
  const trimmed = name?.trim();
  if (trimmed && line.text.includes("{name}")) return line.text.replaceAll("{name}", () => trimmed);
  return line.textNoName ?? line.text;
}

/**
 * Buddy's line for a category when it has several: never the one shown last (`lastId`) unless it is
 * the only one. `random` is a number in [0, 1) (injectable for tests). `undefined` when the
 * category has no line.
 */
export function pickLine(
  lines: readonly BuddyLine[],
  category: BuddyLineCategory,
  name?: string,
  lastId?: string,
  random: number = Math.random(),
): { id: string; text: string } | undefined {
  const all = lines.filter((l) => l.category === category);
  const pool = all.length > 1 ? all.filter((l) => l.id !== lastId) : all;
  const line = pool[Math.min(pool.length - 1, Math.floor(random * pool.length))];
  if (!line) return undefined;
  const text = buddyLine([line], category, name);
  return text === undefined ? undefined : { id: line.id, text };
}

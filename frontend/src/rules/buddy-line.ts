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

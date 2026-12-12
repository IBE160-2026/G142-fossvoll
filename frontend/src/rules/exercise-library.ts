import type { Exercise, ExerciseFamily, ExerciseGroup } from "@/content";

/** One row in the library: a single Exercise, or a family's variants collapsed into one. */
export interface LibraryRow {
  /** The Exercise id, or the family id. */
  key: string;
  name: string;
  /** One member for a plain Exercise; the variants (in content order) for a family. */
  members: Exercise[];
}

/** The Exercises whose name contains `query` (case-insensitive) and that are in ANY of `groups` (none = all). */
export function filterLibrary(
  items: readonly Exercise[],
  query: string,
  groups: readonly ExerciseGroup[],
): Exercise[] {
  const needle = query.trim().toLocaleLowerCase("nb");
  return items.filter(
    (e) =>
      (needle === "" || e.name.toLocaleLowerCase("nb").includes(needle)) &&
      (groups.length === 0 || groups.includes(e.group)),
  );
}

/** Rows in content order; a family's members collapse into one row at its first member's place. */
export function groupByFamily(items: readonly Exercise[], families: readonly ExerciseFamily[]): LibraryRow[] {
  const rows: LibraryRow[] = [];
  const byFamily = new Map<string, LibraryRow>();
  for (const e of items) {
    const family = e.family ? families.find((f) => f.id === e.family) : undefined;
    if (!family) {
      rows.push({ key: e.id, name: e.name, members: [e] });
      continue;
    }
    const existing = byFamily.get(family.id);
    if (existing) existing.members.push(e);
    else {
      const row: LibraryRow = { key: family.id, name: family.name, members: [e] };
      byFamily.set(family.id, row);
      rows.push(row);
    }
  }
  // A family left with one member (filtered) is a plain row under that member's own name.
  return rows.map((r) => (r.key !== r.members[0].id && r.members.length === 1 ? { key: r.members[0].id, name: r.members[0].name, members: r.members } : r));
}

/** Whether the User has an Equipment list and none of `members` uses it ("Ikke i utstyret ditt"). */
export function isOutsideEquipment(members: readonly Exercise[], equipmentIds: readonly string[] | null): boolean {
  return equipmentIds !== null && equipmentIds.length > 0 && members.every((m) => !equipmentIds.includes(m.equipmentId));
}

/** "12 øvelser" / "1 øvelse" from the two templates (each with `{n}`). */
export function countText(n: number, templates: { one: string; other: string }): string {
  return (n === 1 ? templates.one : templates.other).replace("{n}", String(n));
}

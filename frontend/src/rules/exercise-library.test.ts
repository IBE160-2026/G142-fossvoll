import { describe, expect, it } from "vitest";
import type { Exercise } from "@/content";
import { countText, filterLibrary, groupByFamily, isOutsideEquipment } from "./exercise-library";

const ex = (id: string, name: string, group: Exercise["group"], family?: string): Exercise => ({
  id: `exercise.${id}`,
  name,
  equipmentId: "equipment.x",
  group,
  weightType: "machine",
  ...(family ? { family } : {}),
});
const items = [
  ex("bench", "Benkpress", "bryst", "family.bench"),
  ex("squat", "Knebøy", "bein"),
  ex("bench-db", "Benkpress med manualer", "bryst", "family.bench"),
  ex("leg-press", "Beinpress", "bein"),
];

describe("filterLibrary", () => {
  it("returns everything for an empty query and no groups", () => {
    expect(filterLibrary(items, "", [])).toHaveLength(4);
    expect(filterLibrary(items, "   ", [])).toHaveLength(4);
  });
  it("matches the name case-insensitively", () => {
    expect(filterLibrary(items, "BEN", []).map((e) => e.id)).toEqual(["exercise.bench", "exercise.bench-db"]);
  });
  it("matches ANY toggled group, combined with the text", () => {
    expect(filterLibrary(items, "", ["bein", "bryst"])).toHaveLength(4);
    expect(filterLibrary(items, "bein", ["bein"]).map((e) => e.id)).toEqual(["exercise.leg-press"]);
  });
  it("returns nothing when nothing matches", () => {
    expect(filterLibrary(items, "zzz", [])).toEqual([]);
  });
});

describe("groupByFamily", () => {
  const families = [{ id: "family.bench", name: "Benkpress" }];
  it("collapses a family's members into one row at its first member's place", () => {
    const rows = groupByFamily(items, families);
    expect(rows.map((r) => r.key)).toEqual(["family.bench", "exercise.squat", "exercise.leg-press"]);
    expect(rows[0].members.map((m) => m.id)).toEqual(["exercise.bench", "exercise.bench-db"]);
  });
  it("keeps a lone filtered member as a family row, and an unknown family as a plain row", () => {
    expect(groupByFamily([items[2]], families)[0].members).toHaveLength(1);
    expect(groupByFamily([items[0]], [])[0].key).toBe("exercise.bench");
  });
});

describe("countText", () => {
  const t = { one: "{n} øvelse", other: "{n} øvelser" };
  it("uses the singular for one only", () => {
    expect(countText(1, t)).toBe("1 øvelse");
    expect(countText(12, t)).toBe("12 øvelser");
    expect(countText(0, t)).toBe("0 øvelser");
  });
});

describe("family rows left with one member", () => {
  const families = [{ id: "family.bench", name: "Benkpress" }];
  it("becomes a plain row under the member's own name", () => {
    const rows = groupByFamily(filterLibrary(items, "manualer", []), families);
    expect(rows).toEqual([{ key: "exercise.bench-db", name: "Benkpress med manualer", members: [items[2]] }]);
  });
});

describe("isOutsideEquipment", () => {
  const members = [ex("a", "A", "bein")];
  it("is false without an Equipment list", () => {
    expect(isOutsideEquipment(members, null)).toBe(false);
    expect(isOutsideEquipment(members, [])).toBe(false);
  });
  it("is true only when no member uses the listed Equipment", () => {
    expect(isOutsideEquipment(members, ["equipment.other"])).toBe(true);
    expect(isOutsideEquipment(members, ["equipment.x"])).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import ui from "@content/ui.nb.json";
import { HOW_TO_ANIMATION_IDS } from "@/features/logging/how-to-art";
import { buddyLine } from "@/rules/buddy-line";
import { BUDDY_LINE_CATEGORIES, MULTI_LINE_CATEGORIES, content, dateName, EXERCISE_GROUPS, exerciseEquipmentName, exerciseLabel, exerciseName, howToOf, WEIGHT_TYPES, format, GENERIC_SPRITE_ID, kgStepOf, SEED_SPLIT_ID, spriteIdOf } from "./index";

const ID = /^[a-z]+(\.[a-z0-9]+(-[a-z0-9]+)*)+$/;
// Pictographic characters, flags and variation selectors (no emoji anywhere in content).
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{FE0F}\u{200D}]/u;

const allIds = [
  ...content.exercises.map((e) => e.id),
  ...content.equipment.map((e) => e.id),
  ...content.sprites.map((s) => s.id),
  ...content.splits.map((s) => s.id),
  ...content.splits.flatMap((s) => s.workouts.map((w) => w.id)),
  ...content.buddyLines.map((l) => l.id),
];

/** Every string in the content, deep. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("content ids", () => {
  it("are unique", () => {
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it.each(allIds)("%s is a permanent kebab-case slug", (id) => {
    expect(id).toMatch(ID);
  });

  it("use their type's prefix", () => {
    for (const e of content.exercises) expect(e.id).toMatch(/^exercise\./);
    for (const e of content.equipment) expect(e.id).toMatch(/^equipment\./);
    for (const s of content.sprites) expect(s.id).toMatch(/^sprite\./);
    for (const s of content.splits) expect(s.id).toMatch(/^split\./);
    for (const w of content.splits.flatMap((s) => s.workouts)) expect(w.id).toMatch(/^workout\./);
    for (const l of content.buddyLines) expect(l.id).toMatch(/^buddy\./);
  });
});

describe("content references", () => {
  const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id));

  it("every Exercise's Equipment exists", () => {
    const equipment = ids(content.equipment);
    for (const e of content.exercises) expect(equipment, e.id).toContain(e.equipmentId);
  });

  it("every Equipment's sprite exists, and the generic fallback too", () => {
    const sprites = ids(content.sprites);
    for (const e of content.equipment) expect(sprites, e.id).toContain(e.spriteId);
    expect(sprites).toContain(GENERIC_SPRITE_ID);
  });

  it("every Exercise family resolves, and each family has at least two members", () => {
    const families = ids(content.families);
    for (const e of content.exercises) if (e.family) expect(families, e.id).toContain(e.family);
    for (const f of content.families) {
      expect(content.exercises.filter((e) => e.family === f.id).length, f.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("every planned Exercise exists, with a whole number of Sets ≥ 1", () => {
    const exercises = ids(content.exercises);
    for (const w of content.splits.flatMap((s) => s.workouts)) {
      expect(w.exercises.length, w.id).toBeGreaterThan(0);
      for (const e of w.exercises) {
        expect(exercises, w.id).toContain(e.exerciseId);
        expect(Number.isInteger(e.plannedSets) && e.plannedSets >= 1, w.id).toBe(true);
      }
    }
  });
});

describe("Split templates and Exercises (Story 2.6)", () => {
  it("every Exercise has a muscle group and one of the five Equipment types", () => {
    for (const e of content.exercises) expect(EXERCISE_GROUPS, e.id).toContain(e.group);
    for (const g of EXERCISE_GROUPS) expect(content.exercises.some((e) => e.group === g), g).toBe(true);
  });

  it("offers the three 2–3 day templates and the four 4–6 day templates with perWeek = Workout count", () => {
    expect(content.splits.map((s) => [s.id, s.name, s.perWeek])).toEqual([
      ["split.full-body-ab", "Helkropp A/B", 2],
      ["split.upper-lower", "Overkropp/Underkropp", 2],
      ["split.push-pull-legs", "Push/Pull/Bein", 3],
      ["split.upper-lower-4", "Overkropp/Underkropp, 4 dager", 4],
      ["split.ppl-upper-lower-5", "Push/Pull/Bein + Over/Under, 5 dager", 5],
      ["split.body-parts-5", "Kroppsdeler, 5 dager", 5],
      ["split.ppl-x2-6", "Push/Pull/Bein ×2, 6 dager", 6],
    ]);
  });

  it("each group has an Exercise on every Equipment type it can be swapped to (dumbbells cover all groups)", () => {
    for (const g of EXERCISE_GROUPS) {
      expect(content.exercises.some((e) => e.group === g && e.equipmentId === "equipment.dumbbell-rack"), g).toBe(true);
    }
  });

  it("Step 6 strings have their placeholders", () => {
    expect(ui["onboarding.plan.thinking"]).toBe("Buddy tenker …");
    expect(format(ui["onboarding.plan.per-week"], { n: 3 })).toBe("3 økter i uka");
    expect(format(ui["onboarding.plan.remove.question"], { exercise: "Knebøy" })).toBe("Ta bort Knebøy?");
    expect([ui["onboarding.plan.remove.keep"], ui["onboarding.plan.remove.confirm"]]).toEqual(["Behold", "Ta bort"]);
    expect([ui["onboarding.plan.remove"], ui["onboarding.plan.add"], ui["onboarding.plan.home"]]).toEqual([
      "Fjern",
      "Legg til",
      "Til Hjem",
    ]);
  });
});

describe("full Exercise library (Story 3.5)", () => {
  const equipmentIds = new Set(content.equipment.map((e) => e.id));
  const BODYWEIGHT_EQUIPMENT = ["equipment.pull-up-bar", "equipment.floor-mat"];
  const EXPECTED: Record<string, string> = {
    "equipment.dumbbell-rack": "dumbbell",
    "equipment.cable-machine": "cable",
    "equipment.barbell-bench": "barbell",
    "equipment.squat-rack": "barbell",
  };

  it("holds 30–40 Exercises, with the 29 placeholder ids kept", () => {
    expect(content.exercises.length).toBeGreaterThanOrEqual(30);
    expect(content.exercises.length).toBeLessThanOrEqual(40);
    for (const id of ["exercise.bench-press-barbell", "exercise.sit-up-bench", "exercise.lat-pulldown-machine"]) {
      expect(content.exercises.map((e) => e.id)).toContain(id);
    }
  });

  it("every Exercise has a valid weight type that fits its Equipment", () => {
    for (const e of content.exercises) {
      expect(WEIGHT_TYPES, e.id).toContain(e.weightType);
      expect(equipmentIds, e.id).toContain(e.equipmentId);
      const expected = BODYWEIGHT_EQUIPMENT.includes(e.equipmentId) ? "bodyweight" : (EXPECTED[e.equipmentId] ?? "machine");
      expect(e.weightType, e.id).toBe(expected);
    }
  });

  it("every Equipment type resolves to a sprite (its own or the generic Apparat)", () => {
    const sprites = new Set(content.sprites.map((s) => s.id));
    for (const e of content.equipment) expect(sprites, e.id).toContain(spriteIdOf(e.id));
  });

  it("every family member has a variant label, unique within the family", () => {
    for (const f of content.families) {
      const labels = content.exercises.filter((e) => e.family === f.id).map((e) => e.variant);
      for (const l of labels) expect(l, f.id).toBeTruthy();
      expect(new Set(labels).size, f.id).toBe(labels.length);
    }
    for (const e of content.exercises) if (!e.family) expect(e.variant, e.id).toBeUndefined();
  });
});

describe("seed content", () => {
  const nameOf = (id: string) => content.exercises.find((e) => e.id === id)?.name;

  it("keeps the six seed Exercises on five Equipment types", () => {
    const seed = content.splits.find((s) => s.id === SEED_SPLIT_ID)!;
    const ids = new Set(seed.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId)));
    expect(ids.size).toBe(6);
    expect(content.equipment).toHaveLength(11);
    expect(new Set([...ids].map((id) => content.exercises.find((e) => e.id === id)?.equipmentId)).size).toBe(5);
  });

  it("Knebøy and Skulderpress (stang) share the Knebøystativ, so Helkropp A has 5 stations (Story 1.5)", () => {
    const equipmentOf = (id: string) => content.exercises.find((e) => e.id === id)?.equipmentId;
    expect(equipmentOf("exercise.squat-barbell")).toBe("equipment.squat-rack");
    expect(equipmentOf("exercise.shoulder-press-barbell")).toBe("equipment.squat-rack");
    const a = content.splits.find((s) => s.id === SEED_SPLIT_ID)!.workouts[0];
    expect(new Set(a.exercises.map((x) => equipmentOf(x.exerciseId))).size).toBe(5);
  });

  it("seeds Helkropp A/B: the same six Exercises, 3 Sets each, in two orders", () => {
    const split = content.splits.find((s) => s.id === SEED_SPLIT_ID)!;
    expect(split.name).toBe("Helkropp A/B");
    const [a, b] = split.workouts;
    expect([a.id, a.name, b.id, b.name]).toEqual([
      "workout.full-body-a",
      "Helkropp A",
      "workout.full-body-b",
      "Helkropp B",
    ]);
    expect(a.exercises.map((e) => nameOf(e.exerciseId))).toEqual([
      "Benkpress",
      "Knebøy",
      "Skulderpress",
      "Bicepscurl",
      "Nedtrekk",
      "Triceps pushdown",
    ]);
    expect(b.exercises.map((e) => nameOf(e.exerciseId))).toEqual([
      "Knebøy",
      "Nedtrekk",
      "Benkpress",
      "Triceps pushdown",
      "Skulderpress",
      "Bicepscurl",
    ]);
    // 18 Sets × 15 XP + 50 = the PRD's 320 XP bar.
    for (const w of [a, b]) expect(w.exercises.reduce((n, e) => n + e.plannedSets, 0) * 15 + 50).toBe(320);
  });
});

describe("Buddy lines", () => {
  it.each(content.buddyLines.map((l) => [l.id, l] as const))("%s: at most one ! and no emoji", (_, line) => {
    for (const text of [line.text, line.textNoName].filter((t) => t !== undefined)) {
      expect(text.split("!").length - 1, text).toBeLessThanOrEqual(1);
      expect(text).not.toMatch(EMOJI);
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
    }
  });

  it.each(content.buddyLines.map((l) => [l.id, l] as const))("%s: {name} only with a no-name variant", (_, line) => {
    if (line.text.includes("{name}")) {
      expect(line.textNoName).toBeDefined();
    }
    if (line.textNoName !== undefined) {
      expect(line.text).toContain("{name}");
      expect(line.textNoName).not.toContain("{name}");
      expect(line.textNoName.replaceAll("{weeks}", "")).not.toMatch(/[{}]/);
    }
    // No other placeholders.
    // (`{max}` on the reality-conflict line is filled with `format`.)
    const allowed =
      line.category === "reality-conflict" || line.category === "reality-conflict-topic"
        ? ["{name}", "{max}"]
        : line.category === "milestone"
          ? ["{name}", "{weeks}"]
          : line.category === "nudge"
            ? ["{kg}", "{next}"]
            : ["{name}"];
    expect(allowed.reduce((t, p) => t.replaceAll(p, ""), line.text)).not.toMatch(/[{}]/);
  });

  it("the nudge line carries {kg} and {next} and no name", () => {
    const line = content.buddyLines.find((l) => l.category === "nudge");
    expect(line?.text).toContain("{kg}");
    expect(line?.text).toContain("{next}");
    expect(line?.textNoName).toBeUndefined();
  });

  it("the reality-conflict line carries the {max} placeholder", () => {
    const line = content.buddyLines.find((l) => l.category === "reality-conflict");
    expect(line?.text).toContain("{max}");
  });

  it("every category is a known BuddyLineCategory; only the greetings have several lines", () => {
    const categories = content.buddyLines.map((l) => l.category);
    for (const c of categories) expect(BUDDY_LINE_CATEGORIES).toContain(c);
    for (const c of new Set(categories)) {
      const count = categories.filter((x) => x === c).length;
      if ((MULTI_LINE_CATEGORIES as readonly string[]).includes(c)) expect(count, c).toBeGreaterThanOrEqual(2);
      else expect(count, c).toBe(1);
    }
  });

  it("line ids are unique", () => {
    const ids = content.buddyLines.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a line for every category Hjem and the coming stories use", () => {
    const categories = new Set(content.buddyLines.map((l) => l.category));
    for (const c of BUDDY_LINE_CATEGORIES) expect(categories).toContain(c);
    // Story 1.5 builds the Gym Room, so the temporary "room coming soon" line is gone.
    expect(content.buddyLines.map((l) => l.id)).not.toContain("buddy.room-coming-soon");
  });
});

describe("all content strings", () => {
  it("have no emoji", () => {
    for (const s of [...strings(content), ...strings(ui)]) expect(s).not.toMatch(EMOJI);
  });
});

describe("format", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(format("Neste: {workout}", { workout: "Helkropp A" })).toBe("Neste: Helkropp A");
    expect(format("til nivå {level}", { level: 2 })).toBe("til nivå 2");
    expect(format("Hei, {name}!", {})).toBe("Hei, {name}!");
    expect(format("{constructor}", {})).toBe("{constructor}");
  });
});

describe("spriteIdOf", () => {
  it("gives the Equipment's own sprite", () => {
    expect(spriteIdOf("equipment.squat-rack")).toBe("sprite.squat-rack");
  });

  it("falls back to the generic Apparat for unknown Equipment or a missing sprite", () => {
    expect(spriteIdOf("equipment.rowing-machine")).toBe(GENERIC_SPRITE_ID);
    const data = { equipment: [{ id: "equipment.x", name: "X", spriteId: "sprite.x", kgStep: 2.5 }], sprites: [] };
    expect(spriteIdOf("equipment.x", data)).toBe(GENERIC_SPRITE_ID);
  });
});

describe("Gym Room strings (Story 1.5)", () => {
  it("have their placeholders", () => {
    expect(format(ui["rom.progress"], { n: 1, total: 6 })).toBe("Øvelse 1 av 6");
    expect(format(ui["rom.document-title"], { workout: "Helkropp A" })).toBe("Treningsrommet: Helkropp A");
    expect(format(ui["rom.edge-chip"], { n: 5 })).toBe("5 til");
    expect(format(ui["xp.bar.valuetext.session"], { xp: 120, total: 320 })).toBe("120 av 320 XP");
    expect(format(ui["xp.pop.amount"], { xp: 15 })).toBe("+15");
    const name = format(ui["rom.tag.name"], { exercise: "Benkpress", n: 1, total: 6 });
    expect(format(ui["rom.tag.next"], { name })).toBe("Benkpress, øvelse 1 av 6, neste");
    expect(ui["rom.finish-empty.question"]).toBe("Avslutte uten å logge noe?");
    expect(ui["rom.garderobe.name"]).toBe("Garderobe – avslutt økta");
  });
});

describe("Room progress strings (Story 1.8)", () => {
  it("have their placeholders", () => {
    const name = format(ui["rom.tag.name"], { exercise: "Benkpress", n: 1, total: 6 });
    expect(format(ui["rom.tag.done"], { name })).toBe("Benkpress, øvelse 1 av 6, ferdig");
    const shoulder = format(ui["rom.tag.name"], { exercise: "Skulderpress", n: 3, total: 6 });
    const others = format(ui["rom.tag.done"], { name: "Knebøy" });
    expect(format(ui["rom.tag.shared"], { name: shoulder, equipment: "Knebøystativ", others })).toBe(
      "Skulderpress, øvelse 3 av 6. Knebøystativ, også Knebøy, ferdig",
    );
    expect(format(ui["logging.switch"], { exercise: "Skulderpress" })).toBe("Bytt til Skulderpress");
    expect(ui["rom.progress.done"]).toBe("Alle øvelsene er ferdige");
    expect(ui["logging.docked.garderobe"]).toBe("Garderobe");
    expect(ui["logging.docked.finish"]).toBe("Gå til garderoben når du er ferdig");
  });
});

describe("Logging strings and steps (Story 1.7)", () => {
  it("every Equipment has a kg step: 1 on the dumbbell rack, else 2,5", () => {
    for (const e of content.equipment) expect(e.kgStep, e.id).toBe(e.id === "equipment.dumbbell-rack" ? 1 : 2.5);
    expect(kgStepOf("equipment.unknown")).toBe(2.5);
  });

  it("have their placeholders", () => {
    const meta = format(ui["logging.meta"], { n: 2, total: 3 });
    expect(format(ui["logging.meta.from-last"], { meta })).toBe("Sett 2 av 3 · fylt inn fra sist");
    expect(format(ui["logging.toast"], { n: 1, kg: "60", reps: 8 })).toBe("Sett 1 logget · 60 kg × 8");
    expect(format(ui["logging.status"], { n: 1, kg: "60", reps: 8, xp: 15 })).toBe(
      "Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP.",
    );
    expect(format(ui["stepper.kg.valuetext"], { value: "62,5" })).toBe("62,5 kilo");
    expect(format(ui["stepper.reps.valuetext"], { value: 8 })).toBe("8 reps");
    expect(format(ui["logging.rest.count-up"], { time: "0:45" })).toBe("Pause 0:45");
    expect(ui["logging.docked.go"]).toBe("Gå til apparatet for å logge");
    expect(ui["stepper.invalid"]).toBe("Sjekk tallet");
  });

  it("Fix a Set (Story 1.8b): pip names, the dialog and its status messages", () => {
    expect(format(ui["logging.pip.done"], { n: 1, kg: "62,5", reps: 8 })).toBe("Sett 1, 62,5 kilo, 8 reps, logget");
    expect(format(ui["logging.pip.now"], { n: 2 })).toBe("Sett 2, nå");
    expect(format(ui["logging.pip.todo"], { n: 3 })).toBe("Sett 3");
    expect(ui["logging.set.question"]).toBe(ui["kit.dialog.question"]);
    expect([ui["logging.set.cancel"], ui["logging.set.edit"], ui["logging.set.delete"]]).toEqual([
      "Avbryt",
      "Endre sett",
      "Slett sett",
    ]);
    expect([ui["logging.set.delete-question"], ui["logging.set.keep"], ui["logging.set.delete-confirm"]]).toEqual([
      "Slette settet?",
      "Behold",
      "Slett",
    ]);
    expect(format(ui["logging.set.edit-title"], { n: 2 })).toBe("Endre sett 2");
    expect(ui["logging.set.save"]).toBe("Lagre");
    expect(format(ui["logging.set.status-edited"], { n: 2, kg: "62,5", reps: 8 })).toBe(
      "Sett 2 endret, 62,5 kilo, 8 reps.",
    );
    expect(format(ui["logging.set.status-deleted"], { n: 2 })).toBe("Sett 2 slettet.");
  });

  it("Buddy has the first-time and save-failed lines", () => {
    const text = (category: string) => content.buddyLines.find((l) => l.category === category)?.text;
    expect(text("first-time")).toBe("Første gang! Velg en vekt som føles grei.");
    expect(text("save-failed")).toBe("Jeg fikk ikke lagret settet. Prøv igjen?");
    expect(text("rest")).toBe("Pust ut litt. Klar når du er.");
  });
});

describe("Stale Session strings (Story 1.11)", () => {
  it("have their copy", () => {
    expect(ui["hjem.stale.question"]).toBe("Hei John! Økta di fra i går står fortsatt åpen. Fortsett eller avslutt og lagre?");
    expect(ui["hjem.stale.continue"]).toBe("Fortsett økta");
    expect(ui["hjem.stale.finish"]).toBe("Avslutt og lagre");
  });
});

describe("shared names", () => {
  it("names an Exercise, with its variant as a label, and falls back to the id", () => {
    expect(exerciseName("exercise.squat-barbell")).toBe("Knebøy");
    expect(exerciseLabel("exercise.bench-press-barbell")).toBe("Benkpress (Stang)");
    expect(exerciseLabel("exercise.squat-barbell")).toBe("Knebøy");
    expect(exerciseName("exercise.unknown")).toBe("exercise.unknown");
    expect(exerciseLabel("exercise.unknown")).toBe("exercise.unknown");
  });
  it("names an Exercise's Equipment, or nothing for an unknown one", () => {
    expect(exerciseEquipmentName("exercise.bench-press-barbell")).not.toBe("");
    expect(exerciseEquipmentName("exercise.unknown")).toBe("");
  });
  it("writes a date as words, long or short", () => {
    expect(dateName("2026-11-17")).toBe("Tirsdag 17. nov");
    expect(dateName("2026-11-25", "short")).toBe("Ons 25. nov");
    expect(dateName("2026-12-13", "short")).toBe("Søn 13. des");
    expect(dateName("2026-12-14")).toBe("Mandag 14. des");
  });
});

describe("How-To", () => {
  const LAUNCH = [
    "exercise.bench-press-barbell",
    "exercise.squat-barbell",
    "exercise.shoulder-press-barbell",
    "exercise.biceps-curl-dumbbell",
    "exercise.lat-pulldown-machine",
    "exercise.triceps-pushdown-cable",
  ];
  it("has an entry for each of the six launch Exercises", () => {
    for (const id of LAUNCH) expect(howToOf(id), id).toBeDefined();
  });
  it("every entry points at an existing Exercise, once", () => {
    const ids = new Set(content.exercises.map((e) => e.id));
    const seen = content.howTo.map((h) => h.exerciseId);
    for (const id of seen) expect(ids, id).toContain(id);
    expect(new Set(seen).size).toBe(seen.length);
  });
  it("every entry has an animation and an NHI source checked on a date", () => {
    for (const h of content.howTo) {
      expect(HOW_TO_ANIMATION_IDS, h.exerciseId).toContain(h.animationId);
      expect(h.source?.name, h.exerciseId).toBe("Norsk Helseinformatikk (NHI)");
      expect(h.source?.title, h.exerciseId).toBeTruthy();
      expect(h.source?.url, h.exerciseId).toMatch(/^https:\/\/nhi\.no\/trening\/treningsovelser\/[a-z-]+\/[a-z0-9-]+$/);
      expect(h.checkedOn, h.exerciseId).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("every entry has key notes: a start and an execution, short sentences, at most one warning", () => {
    for (const h of content.howTo) {
      expect(h.notes?.start.length, h.exerciseId).toBeGreaterThanOrEqual(1);
      expect(h.notes?.execution.length, h.exerciseId).toBeGreaterThanOrEqual(2);
      for (const line of [...h.notes!.start, ...h.notes!.execution, ...(h.notes!.warning ? [h.notes!.warning] : [])]) {
        expect(line, h.exerciseId).toMatch(/^[A-ZÆØÅ].*\.$/);
        expect(line.length, line).toBeLessThanOrEqual(90);
      }
    }
    // Only NHI's Militærpress page carries a warning.
    expect(content.howTo.filter((h) => h.notes?.warning).map((h) => h.exerciseId)).toEqual(["exercise.shoulder-press-barbell"]);
  });

  it("an Exercise without an entry has none", () => {
    expect(howToOf("exercise.hip-thrust-barbell")).toBeUndefined();
    expect(howToOf("exercise.unknown")).toBeUndefined();
  });
});

describe("the AI's choices (Story 6.5)", () => {
  const topicLines = (category: string) => content.buddyLines.filter((l) => l.category === category);

  it("has the three adaptations, each with a card label", () => {
    expect(content.adaptations.map((a) => a.id)).toEqual([
      "adaptation.fewer-sets",
      "adaptation.shorter-workouts",
      "adaptation.focus-first",
    ]);
    for (const a of content.adaptations) expect(a.label.length).toBeGreaterThan(0);
  });

  it("has a Reality Check line for each question, and ledig only when there is no conflict", () => {
    expect(topicLines("reality-conflict-topic").map((l) => l.topic).sort()).toEqual(["barn", "jobb", "skole", "travle-helger"]);
    expect(topicLines("reality-ok-topic").map((l) => l.topic).sort()).toEqual(["barn", "jobb", "ledig", "skole", "travle-helger"]);
    expect(content.buddyLines.find((l) => l.id === "buddy.reality-conflict-helger")?.topic).toBe("travle-helger");
  });

  it("every conflict line carries {max}, no ok line does, and none has a {name}", () => {
    for (const l of topicLines("reality-conflict-topic")) expect(l.text, l.id).toContain("{max}");
    for (const l of topicLines("reality-ok-topic")) expect(l.text, l.id).not.toContain("{max}");
    for (const l of [...topicLines("reality-conflict-topic"), ...topicLines("reality-ok-topic"), ...topicLines("plan-why")]) {
      expect(l.text, l.id).not.toContain("{name}");
    }
  });

  it("has the three why lines and Buddy's offline line", () => {
    expect(topicLines("plan-why").map((l) => l.id)).toEqual([
      "buddy.plan-why-few-days",
      "buddy.plan-why-focus",
      "buddy.plan-why-calm-start",
    ]);
    expect(buddyLine(content.buddyLines, "ai-offline")).toBe("Buddy trenger nett for å finne på noe personlig. Planen din virker fortsatt.");
    expect(ui["ai.caption"]).toBe("Tilpasset av Buddy");
  });

  it("no line blames or advises on health", () => {
    const words = /\b(skyld|burde|må ta|lat|dårlig|smerte|skade|diagnose)\b/i;
    for (const l of content.buddyLines.filter((l) => /reality-.*-topic|plan-why|ai-offline/.test(l.category))) {
      expect(l.text, l.id).not.toMatch(words);
    }
  });
});

describe("privacy note (Story 8.5)", () => {
  const note = Object.entries(ui).filter(([key]) => key.startsWith("personvern.") || key.startsWith("innstillinger.privacy."));

  it("names the four processors and what each gets", () => {
    expect(ui["personvern.who.supabase"]).toMatch(/^Supabase/);
    expect(ui["personvern.who.railway"]).toMatch(/^Railway/);
    expect(ui["personvern.who.openrouter"]).toMatch(/^OpenRouter/);
    expect(ui["personvern.who.openrouter"]).toMatch(/bare målene dine og svarene dine fra Hverdagen din/);
    expect(ui["personvern.who.openrouter"]).toMatch(/aldri navn, e-post eller historikk/);
    expect(ui["personvern.who.resend"]).toMatch(/^Resend/);
    expect(ui["personvern.who.resend"]).toMatch(/e-postadressen din/);
  });

  it("says where the data lives and how long it is kept", () => {
    expect(ui["personvern.where.server"]).toContain("Supabase i Vest-Europa");
    expect(ui["personvern.keep.server"]).toMatch(/sletter kontoen/);
    expect(ui["personvern.keep.reset"]).toContain("1 time");
  });

  it("points at the real Konto buttons, and every placeholder is one the page fills", () => {
    for (const key of ["personvern.rights.download", "personvern.rights.delete", "personvern.rights.remove"] as const) {
      expect(ui[key], key).toContain("«{button}»");
      expect(format(ui[key], { button: "X" }), key).not.toMatch(/\{\w+\}/);
    }
    expect(ui["account.export.open"]).toBe("Last ned dataene mine");
    expect(ui["account.delete.open"]).toBe("Slett kontoen");
  });

  it("holds no age question, no contact address and no emoji", () => {
    for (const [key, text] of note) {
      expect(text, key).not.toMatch(/@|mailto|\baldersgrense\b|\b\d+ år\b/i);
      expect(text, key).not.toMatch(EMOJI);
    }
  });
});

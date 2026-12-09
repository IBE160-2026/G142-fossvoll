// Typed access to the reviewed bokmål content in `content/` (bundled into the app).
// Records reference content only by these permanent ids, never by copied text.
import buddyJson from "@content/buddy.nb.json";
import equipmentJson from "@content/equipment.nb.json";
import exercisesJson from "@content/exercises.nb.json";
import splitsJson from "@content/splits.nb.json";

export interface Exercise {
  id: string;
  name: string;
  equipmentId: string;
}

export interface Equipment {
  id: string;
  name: string;
  spriteId: string;
}

export interface Sprite {
  id: string;
  name: string;
}

export interface WorkoutTemplateExercise {
  exerciseId: string;
  plannedSets: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: WorkoutTemplateExercise[];
}

export interface SplitTemplate {
  id: string;
  name: string;
  /** In rotation order. */
  workouts: WorkoutTemplate[];
}

/** Every Buddy line category (content.test.ts checks the JSON against it). */
export const BUDDY_LINE_CATEGORIES = ["greeting-happy", "set-logged", "rest", "zero-set"] as const;

export type BuddyLineCategory = (typeof BUDDY_LINE_CATEGORIES)[number];

export interface BuddyLine {
  id: string;
  category: BuddyLineCategory;
  /** May contain `{name}`; then `textNoName` is set. */
  text: string;
  /** The same line without the User's name. */
  textNoName?: string;
}

export interface Content {
  exercises: Exercise[];
  equipment: Equipment[];
  sprites: Sprite[];
  splits: SplitTemplate[];
  buddyLines: BuddyLine[];
}

export const content: Content = {
  exercises: exercisesJson.exercises,
  equipment: equipmentJson.equipment,
  sprites: equipmentJson.sprites,
  splits: splitsJson.splits,
  buddyLines: buddyJson.lines as BuddyLine[],
};

/** Fallback sprite for Equipment without its own. */
export const GENERIC_SPRITE_ID = "sprite.generic-machine";

/** The temporary plan seeded on first start (Epic 2 replaces it with onboarding). */
export const SEED_SPLIT_ID = "split.full-body-ab";

/** Fills `{key}` placeholders in a content string, e.g. `format("Neste: {workout}", { workout })`. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}

/**
 * The sprite id for an Equipment type: its own when both it and its sprite are in the
 * content, else the generic "Apparat" sprite.
 */
export function spriteIdOf(equipmentId: string, data: Pick<Content, "equipment" | "sprites"> = content): string {
  const spriteId = data.equipment.find((e) => e.id === equipmentId)?.spriteId;
  return spriteId && data.sprites.some((s) => s.id === spriteId) ? spriteId : GENERIC_SPRITE_ID;
}

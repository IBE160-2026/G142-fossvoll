// Typed access to the reviewed bokmål content in `content/` (bundled into the app).
// Records reference content only by these permanent ids, never by copied text.
import buddyJson from "@content/buddy.nb.json";
import equipmentJson from "@content/equipment.nb.json";
import exercisesJson from "@content/exercises.nb.json";
import howToJson from "@content/how-to.nb.json";
import adaptationsJson from "@content/adaptations.nb.json";
import splitsJson from "@content/splits.nb.json";
import uiJson from "@content/ui.nb.json";

/** The muscle group an Exercise trains (the same ids as the focus chips, bar "hele-kroppen"). */
export const EXERCISE_GROUPS = ["bein", "rygg", "bryst", "skuldre", "armer", "mage"] as const;

export type ExerciseGroup = (typeof EXERCISE_GROUPS)[number];

/** What the Exercise is lifted with. */
export const WEIGHT_TYPES = ["barbell", "dumbbell", "machine", "cable", "bodyweight"] as const;

export type WeightType = (typeof WEIGHT_TYPES)[number];

export interface Exercise {
  id: string;
  name: string;
  equipmentId: string;
  group: ExerciseGroup;
  weightType: WeightType;
  /** Variants of one lift (barbell, dumbbell, cable) share a family slug; the library shows them as one row. */
  family?: string;
  /** The label "Velg variant" shows for a member of a family ("Stang", "Manualer", "Kabel", "Maskin"). */
  variant?: string;
}

/** A group of variants of one lift. */
export interface ExerciseFamily {
  id: string;
  name: string;
}

export interface Equipment {
  id: string;
  name: string;
  spriteId: string;
  /** The kg step of the Logging sheet's − / +: 2.5 on barbell, machine and cable, 1 on dumbbell. */
  kgStep: number;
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
  /** Workouts per week: the Workout count. */
  perWeek: number;
}

/** Categories with several lines, so Buddy never repeats the previous one (UX-DR21). */
export const MULTI_LINE_CATEGORIES = [
  "greeting-happy",
  "greeting-sad",
  "reality-ok-topic",
  "reality-conflict-topic",
  "plan-why",
  "weekly-greeting",
] as const;

/** Every Buddy line category (content.test.ts checks the JSON against it). */
export const BUDDY_LINE_CATEGORIES = [
  "greeting-happy",
  "set-logged",
  "rest",
  "zero-set",
  "account-pending",
  "account-ask",
  "signin-offline",
  "export-offline",
  "delete-offline",
  "signin-again",
  "reality-ok-topic",
  "reality-conflict-topic",
  "plan-why",
  "ai-offline",
  "goals-intro",
  "equipment-intro",
  "reality-conflict",
  "reality-ok",
  "plan-pick",
  "plan-chosen",
  "first-time",
  "plan-empty",
  "save-failed",
  "finish-lett",
  "finish-passe",
  "finish-tung",
  "finish-lav",
  "finish-skip",
  "first-week",
  "milestone-4",
  "milestone",
  "greeting-sad",
  "emote-sad",
  "fremgang-empty",
  "nudge",
  "weekly-ask",
  "weekly-yes",
  "weekly-no",
  "weekly-blocked",
  "weekly-greeting-title",
  "weekly-greeting",
] as const;

export type BuddyLineCategory = (typeof BUDDY_LINE_CATEGORIES)[number];

export interface BuddyLine {
  id: string;
  category: BuddyLineCategory;
  /** May contain `{name}` (then `textNoName` is set), on `reality-conflict` `{max}`, on `milestone` `{weeks}`, on `nudge` `{kg}` and `{next}` (filled with `format`). */
  text: string;
  /** The same line without the User's name. */
  textNoName?: string;
  /** For `reality-ok-topic` and `reality-conflict-topic`: the question the line is about, or `ledig`. */
  topic?: RealityTopic;
}

/** What a topic Reality Check line is about: a question answered "ja", or `ledig` (all four "nei"). */
export type RealityTopic = "jobb" | "travle-helger" | "barn" | "skole" | "ledig";

/** An adaptation the AI may add to a Split option: a permanent id and its card label. */
export interface Adaptation {
  id: string;
  label: string;
}

/** Where an Exercise's form was checked (NFR-4): a named trusted source, checked once. */
export interface HowToSource {
  name: string;
  title: string;
  url: string;
}

/** Key form notes, paraphrased from the source page in its structure. */
export interface HowToNotes {
  /** "Utgangsstilling". */
  start: string[];
  /** "Utførelse". */
  execution: string[];
  /** The source's own warning, when it has one. */
  warning?: string;
}

/** How-To data for one Exercise: its Buddy animation, key form notes and the source both were checked against. */
export interface HowTo {
  exerciseId: string;
  /** The art in `features/logging/how-to-art` (e.g. `how-to.squat-barbell`); none shows a placeholder. */
  animationId?: string;
  source?: HowToSource;
  /** When the animation's form was checked against the source (YYYY-MM-DD). */
  checkedOn?: string;
  notes?: HowToNotes;
}

export interface Content {
  howTo: HowTo[];
  exercises: Exercise[];
  families: ExerciseFamily[];
  equipment: Equipment[];
  sprites: Sprite[];
  splits: SplitTemplate[];
  buddyLines: BuddyLine[];
  adaptations: Adaptation[];
}

export const content: Content = {
  howTo: howToJson.howTo,
  exercises: exercisesJson.exercises as Exercise[],
  families: exercisesJson.families,
  equipment: equipmentJson.equipment,
  sprites: equipmentJson.sprites,
  splits: splitsJson.splits.map((s) => ({ ...s, perWeek: s.workouts.length })),
  buddyLines: buddyJson.lines as BuddyLine[],
  adaptations: adaptationsJson.adaptations,
};

/** Fallback sprite for Equipment without its own. */
export const GENERIC_SPRITE_ID = "sprite.generic-machine";

/** The Split the Story 1.4 seed writer (and its tests) use; onboarding offers it as one option. */
export const SEED_SPLIT_ID = "split.full-body-ab";

/** The kg step for Equipment the content does not know. */
export const DEFAULT_KG_STEP = 2.5;

/** The kg step of an Equipment type's − / + (2.5, or 1 on the dumbbell rack). */
export function kgStepOf(equipmentId: string, data: Pick<Content, "equipment"> = content): number {
  return data.equipment.find((e) => e.id === equipmentId)?.kgStep ?? DEFAULT_KG_STEP;
}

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

/** The library Exercise with this id, or `undefined`. */
export const exerciseOf = (id: string): Exercise | undefined => content.exercises.find((e) => e.id === id);

/** An Exercise's name ("Benkpress"); the id itself for one the content does not know. */
/** The Exercise's How-To, or `undefined` when it has none (then no "?" is shown). */
export const howToOf = (exerciseId: string): HowTo | undefined =>
  content.howTo.find((h) => h.exerciseId === exerciseId);

export const exerciseName = (id: string): string => exerciseOf(id)?.name ?? id;

/** The name with its variant when it has one: "Benkpress (Stang)". */
export function exerciseLabel(id: string): string {
  const e = exerciseOf(id);
  if (!e) return id;
  return e.variant ? `${e.name} (${e.variant})` : e.name;
}

/** "Benk med stang", or "" for an Exercise or Equipment the content does not know. */
export function exerciseEquipmentName(exerciseId: string): string {
  const equipmentId = exerciseOf(exerciseId)?.equipmentId;
  return content.equipment.find((e) => e.id === equipmentId)?.name ?? "";
}

/**
 * A local date (YYYY-MM-DD) as words, with names from `ui.nb.json`: "long" is "Tirsdag 17. nov",
 * "short" is "Tir 17. nov" (the weekday's first three letters).
 */
export function dateName(localDate: string, form: "long" | "short" = "long"): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const day = new Date(Date.UTC(y!, m! - 1, d!));
  const weekday = uiJson[`streak.day.${((day.getUTCDay() + 6) % 7) + 1}` as "streak.day.1"];
  const name = form === "short" ? weekday.slice(0, 3) : weekday;
  const month = uiJson[`streak.month.${m}` as "streak.month.1"];
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${d}. ${month}`;
}

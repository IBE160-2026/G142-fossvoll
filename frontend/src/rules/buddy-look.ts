// Buddy's look: the options the User picks in onboarding and the shape of the saved
// `BuddyLook`. Pure: no React, no Dexie. Option ids are permanent kebab-case slugs.

export const GENDERS = ["gutt", "jente"] as const;
export type Gender = (typeof GENDERS)[number];

export const SKINS = ["fersken", "dyp-brun", "lys", "gyllen", "lavendel"] as const;
export type Skin = (typeof SKINS)[number];

export const HAIR_COLORS = ["brun", "svart", "blond", "plomme"] as const;
export type HairColor = (typeof HAIR_COLORS)[number];

/** Three shapes per gender preset; all six stay available whatever the gender. */
export const GUTT_HAIR_SHAPES = ["kort", "pigg", "sidekam"] as const;
export const JENTE_HAIR_SHAPES = ["bob", "knute", "lang"] as const;
export const HAIR_SHAPES = [...GUTT_HAIR_SHAPES, ...JENTE_HAIR_SHAPES] as const;
export type HairShape = (typeof HAIR_SHAPES)[number];

export const EYES = ["prikk", "glad"] as const;
export type Eyes = (typeof EYES)[number];

export const LEGS = ["bare", "sokker"] as const;
export type Legs = (typeof LEGS)[number];

export const SHOES = ["korall", "mynte", "gull"] as const;
export type Shoes = (typeof SHOES)[number];

/** What is saved as `BuddyLook` (and kept as the onboarding draft). */
export interface BuddyLookData {
  gender: Gender;
  skin: Skin;
  hairColor: HairColor;
  hairShape: HairShape;
  headband: boolean;
  eyes: Eyes;
  cheeks: boolean;
  moustache: boolean;
  glasses: boolean;
  legs: Legs;
  shoes: Shoes;
}

/** Today's art: Fersken, Brun, the default shape, headband on, Korall shoes, bare legs. */
export const DEFAULT_LOOK: BuddyLookData = {
  gender: "gutt",
  skin: "fersken",
  hairColor: "brun",
  hairShape: "kort",
  headband: true,
  eyes: "prikk",
  cheeks: true,
  moustache: false,
  glasses: false,
  legs: "bare",
  shoes: "korall",
};

/** All six hair shapes, the chosen gender's three first. */
export function hairShapesFor(gender: Gender): readonly HairShape[] {
  return gender === "jente" ? [...JENTE_HAIR_SHAPES, ...GUTT_HAIR_SHAPES] : [...GUTT_HAIR_SHAPES, ...JENTE_HAIR_SHAPES];
}

function pick<T extends string>(options: readonly T[], value: unknown, fallback: T): T {
  return typeof value === "string" && (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** A complete look from anything stored: unknown or missing fields fall back to the default. */
export function normalizeLook(value: unknown): BuddyLookData {
  const v = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const d = DEFAULT_LOOK;
  return {
    gender: pick(GENDERS, v.gender, d.gender),
    skin: pick(SKINS, v.skin, d.skin),
    hairColor: pick(HAIR_COLORS, v.hairColor, d.hairColor),
    hairShape: pick(HAIR_SHAPES, v.hairShape, d.hairShape),
    headband: flag(v.headband, d.headband),
    eyes: pick(EYES, v.eyes, d.eyes),
    cheeks: flag(v.cheeks, d.cheeks),
    moustache: flag(v.moustache, d.moustache),
    glasses: flag(v.glasses, d.glasses),
    legs: pick(LEGS, v.legs, d.legs),
    shoes: pick(SHOES, v.shoes, d.shoes),
  };
}

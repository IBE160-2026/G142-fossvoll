import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK, GUTT_HAIR_SHAPES, HAIR_SHAPES, hairShapesFor, JENTE_HAIR_SHAPES, normalizeLook } from "./buddy-look";

describe("hairShapesFor", () => {
  it("puts the gender's three shapes first and keeps all six", () => {
    expect(hairShapesFor("gutt").slice(0, 3)).toEqual([...GUTT_HAIR_SHAPES]);
    expect(hairShapesFor("jente").slice(0, 3)).toEqual([...JENTE_HAIR_SHAPES]);
    for (const gender of ["gutt", "jente"] as const) {
      expect([...hairShapesFor(gender)].sort()).toEqual([...HAIR_SHAPES].sort());
    }
  });

  it("includes the default shape", () => {
    expect(hairShapesFor("jente")).toContain(DEFAULT_LOOK.hairShape);
  });
});

describe("normalizeLook", () => {
  it("returns the default look for nothing or junk", () => {
    expect(normalizeLook(undefined)).toEqual(DEFAULT_LOOK);
    expect(normalizeLook(null)).toEqual(DEFAULT_LOOK);
    expect(normalizeLook("x")).toEqual(DEFAULT_LOOK);
  });

  it("keeps known ids and replaces unknown ones field by field", () => {
    const look = normalizeLook({ skin: "lavendel", hairColor: "rosa", glasses: true, shoes: 3, headband: "yes" });
    expect(look).toEqual({ ...DEFAULT_LOOK, skin: "lavendel", glasses: true });
  });

  it("is idempotent", () => {
    const look = normalizeLook({ gender: "jente", hairShape: "lang", legs: "sokker", moustache: true });
    expect(normalizeLook(look)).toEqual(look);
  });
});

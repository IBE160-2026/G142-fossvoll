import { describe, expect, it } from "vitest";
import { content, GENERIC_SPRITE_ID } from "@/content";
import { stationSprite } from "./sprite";
import { GENERIC_MACHINE } from "./station-sprites";

describe("station sprite art", () => {
  it("every content sprite has its own art; only the generic id draws Apparat", () => {
    for (const { id } of content.sprites) {
      if (id === GENERIC_SPRITE_ID) expect(stationSprite(id), id).toBe(GENERIC_MACHINE);
      else expect(stationSprite(id), id).not.toBe(GENERIC_MACHINE);
    }
  });

  it("every Equipment's sprite has its own art", () => {
    for (const { id, spriteId } of content.equipment) expect(stationSprite(spriteId), id).not.toBe(GENERIC_MACHINE);
  });

  it("a sprite id without art falls back to Apparat", () => {
    expect(stationSprite("sprite.rowing-machine")).toBe(GENERIC_MACHINE);
  });
});

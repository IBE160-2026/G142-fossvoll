import { describe, expect, it } from "vitest";
import { keyBytes, notificationPermission, pushSupport } from "./push-client";

describe("keyBytes", () => {
  it("reads a URL-safe base64 VAPID key (65 bytes, starting 0x04)", () => {
    const bytes = keyBytes("BGb35EU7CkVpthdNMuM9U8umBhCMKdBXDs43T1MilueVESAsqPVzpZbyXx9G1qdJf6CEFTbzshjxG-Erzwejj_E");
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4);
  });

  it("pads and maps - and _", () => {
    expect([...keyBytes("-_8")]).toEqual([251, 255]);
  });
});

describe("without a browser", () => {
  it("says unsupported, never throws", () => {
    expect(pushSupport()).toBe("unsupported");
    expect(notificationPermission()).toBe("unsupported");
  });
});

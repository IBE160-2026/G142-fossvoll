import { describe, expect, it } from "vitest";
import ui from "@content/ui.nb.json";
import { documentTitle } from "./document-title";

describe("documentTitle", () => {
  it("joins screen and app name with an en dash", () => {
    expect(documentTitle("Plan", "RepRoute")).toBe("Plan – RepRoute");
  });

  it("builds the Hjem title from content", () => {
    expect(documentTitle(ui["screen.hjem.title"])).toBe("Hjem – RepRoute");
  });
});

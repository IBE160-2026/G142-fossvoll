import { describe, expect, it } from "vitest";
import { content, type BuddyLine } from "@/content";
import { buddyLine } from "./buddy-line";

const LINES: BuddyLine[] = [
  { id: "buddy.greeting-happy", category: "greeting-happy", text: "Hei, {name}!", textNoName: "Hei!" },
  { id: "buddy.rest", category: "rest", text: "Pust ut." },
];

describe("buddyLine", () => {
  it("uses the no-name variant without a name (until Story 2.2)", () => {
    expect(buddyLine(LINES, "greeting-happy")).toBe("Hei!");
    expect(buddyLine(LINES, "greeting-happy", "  ")).toBe("Hei!");
  });

  it("fills in the name when there is one", () => {
    expect(buddyLine(LINES, "greeting-happy", "John")).toBe("Hei, John!");
    // A name is inserted as is, never read as a replacement pattern.
    expect(buddyLine(LINES, "greeting-happy", "Jo$&n")).toBe("Hei, Jo$&n!");
  });

  it("uses the text as is for a line without {name}", () => {
    expect(buddyLine(LINES, "rest")).toBe("Pust ut.");
    expect(buddyLine(LINES, "rest", "John")).toBe("Pust ut.");
  });

  it("is undefined for a category without a line", () => {
    expect(buddyLine(LINES, "zero-set")).toBeUndefined();
  });

  it("gives the reviewed Hjem greeting", () => {
    expect(buddyLine(content.buddyLines, "greeting-happy")).toBe("Hei! Klar for en økt sammen?");
    expect(buddyLine(content.buddyLines, "room-coming-soon")).toBe(
      "Treningsrommet bygges nå. Snart kan vi trene sammen!",
    );
  });
});

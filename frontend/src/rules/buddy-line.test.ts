import { describe, expect, it } from "vitest";
import { content, type BuddyLine } from "@/content";
import { buddyLine, pickLine } from "./buddy-line";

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
  });
});

describe("pickLine", () => {
  const MANY: BuddyLine[] = [
    { id: "a", category: "greeting-happy", text: "A, {name}.", textNoName: "A." },
    { id: "b", category: "greeting-happy", text: "B, {name}.", textNoName: "B." },
    { id: "c", category: "greeting-happy", text: "C." },
  ];
  it("never picks the line shown last", () => {
    for (const random of [0, 0.34, 0.67, 0.99]) {
      expect(pickLine(MANY, "greeting-happy", "Jo", "a", random)?.id).not.toBe("a");
    }
  });
  it("fills in the name or uses the variant without it", () => {
    expect(pickLine(MANY, "greeting-happy", "Jo", undefined, 0)).toEqual({ id: "a", text: "A, Jo." });
    expect(pickLine(MANY, "greeting-happy", undefined, undefined, 0)).toEqual({ id: "a", text: "A." });
  });
  it("repeats when the category has only one line, and is undefined with none", () => {
    expect(pickLine(MANY.slice(2), "greeting-happy", "Jo", "c")?.id).toBe("c");
    expect(pickLine(MANY, "zero-set")).toBeUndefined();
  });
});

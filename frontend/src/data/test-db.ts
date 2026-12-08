// Test helper: an empty `reproute` database on fake-indexeddb before each test.
// Import "fake-indexeddb/auto" before this module (Dexie reads indexedDB on load).
import { afterEach, beforeEach, vi } from "vitest";
import { db } from "./db";

export function withEmptyDb(): void {
  beforeEach(async () => {
    await db.delete({ disableAutoOpen: false });
    await db.open();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
}

/** Freezes `Date.now()` only (fake-indexeddb still needs real timers). */
export function setNow(iso: string): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

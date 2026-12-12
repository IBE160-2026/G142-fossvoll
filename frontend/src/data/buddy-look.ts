import { useLiveQuery } from "dexie-react-hooks";
import { DEFAULT_LOOK, normalizeLook, type BuddyLookData } from "@/rules/buddy-look";
import { db, type BuddyLook } from "./db";
import { writeEditable } from "./records";

/** The singleton's id. */
export const BUDDY_LOOK_ID = "buddy-look";

/**
 * Saves Buddy's look (record + outbox entry in one transaction). Saving the look already
 * stored writes nothing.
 */
export async function saveBuddyLook(look: BuddyLookData): Promise<BuddyLook> {
  const next = normalizeLook(look);
  const record = await writeEditable<BuddyLook>({
    table: db.buddyLook,
    type: "BuddyLook",
    id: BUDDY_LOOK_ID,
    build: (prev) => {
      if (prev && JSON.stringify(normalizeLook(prev)) === JSON.stringify(next)) return undefined;
      return next;
    },
  });
  return record!;
}

/** The saved look; the default when there is none (an install from before Story 2.2). */
export async function loadBuddyLook(): Promise<BuddyLookData> {
  const row = await db.buddyLook.get(BUDDY_LOOK_ID);
  return row ? normalizeLook(row) : DEFAULT_LOOK;
}

/** The last look read in this page visit, so a Buddy that mounts later does not flash the default. */
let lastKnown: BuddyLookData = DEFAULT_LOOK;

/** Live saved look. Never throws: an unreadable store shows the default look. */
export function useBuddyLook(): BuddyLookData {
  return (
    useLiveQuery(
      async () => {
        try {
          lastKnown = await loadBuddyLook();
        } catch {
          // keep the last known look
        }
        return lastKnown;
      },
      [],
      lastKnown,
    ) ?? DEFAULT_LOOK
  );
}

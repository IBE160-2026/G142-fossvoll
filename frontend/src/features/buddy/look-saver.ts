import type { BuddyLookData } from "@/rules/buddy-look";

interface LookSaverOptions {
  /** The look as stored when the screen opened. */
  initial: BuddyLookData;
  save: (look: BuddyLookData) => Promise<unknown>;
  /** The look to show right now (every pick, and the saved look again after a failure). */
  onChange: (look: BuddyLookData) => void;
  onFail: () => void;
}

/**
 * Applies picks one tap at a time: the new look is shown at once, saves run in order so the
 * last tap is the one stored, and a failed save puts the saved look back (picks queued behind
 * it are dropped, so what is shown is always what is stored).
 */
export function createLookSaver({ initial, save, onChange, onFail }: LookSaverOptions) {
  let committed = initial;
  let current = initial;
  let generation = 0;
  let queue: Promise<void> = Promise.resolve();

  return {
    pick(patch: Partial<BuddyLookData>): void {
      const next = { ...current, ...patch };
      current = next;
      onChange(next);
      const mine = generation;
      queue = queue.then(async () => {
        if (mine !== generation) return;
        try {
          await save(next);
          committed = next;
        } catch (cause: unknown) {
          console.error("RepRoute: could not save Buddy's look", cause);
          generation += 1;
          current = committed;
          onChange(committed);
          onFail();
        }
      });
    },
  };
}

interface PickSaverOptions<T> {
  /** The value as stored when the screen opened. */
  initial: T;
  save: (value: T) => Promise<unknown>;
  /** The value to show right now (every pick, and the saved value again after a failure). */
  onChange: (value: T) => void;
  onFail: () => void;
}

/**
 * Applies picks one tap at a time for a screen that saves on every tap (Buddy's look, the
 * room's colors): the new value is shown at once, saves run in order so the last tap is the one
 * stored, and a failed save puts the saved value back (picks queued behind it are dropped, so
 * what is shown is always what is stored).
 */
export function createPickSaver<T extends object>({ initial, save, onChange, onFail }: PickSaverOptions<T>) {
  let committed = initial;
  let current = initial;
  let generation = 0;
  let queue: Promise<void> = Promise.resolve();

  return {
    pick(patch: Partial<T>): void {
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
          console.error("RepRoute: could not save a pick", cause);
          generation += 1;
          current = committed;
          onChange(committed);
          onFail();
        }
      });
    },
  };
}

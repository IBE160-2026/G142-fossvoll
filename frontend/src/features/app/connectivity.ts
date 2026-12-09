type Listener = (online: boolean) => void;

export interface ConnectivityStore {
  get(): boolean;
  /** Applies an `online`/`offline` event. Returns true only when the state changed. */
  set(online: boolean): boolean;
  subscribe(listener: Listener): () => void;
}

/** Online state, deduped: a repeated event for the same state notifies nobody. */
export function createConnectivityStore(initial: boolean): ConnectivityStore {
  let online = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => online,
    set(next) {
      if (next === online) return false;
      online = next;
      for (const listener of listeners) listener(next);
      return true;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

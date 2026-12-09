import { describe, expect, it, vi } from "vitest";
import { createConnectivityStore } from "./connectivity";

describe("connectivity store", () => {
  it("notifies once per change and dedupes repeated events", () => {
    const store = createConnectivityStore(true);
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.set(false)).toBe(true);
    expect(store.set(false)).toBe(false);
    expect(store.get()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(false);

    expect(store.set(true)).toBe(true);
    expect(store.set(true)).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(true);
  });

  it("does not notify for the initial state or after unsubscribe", () => {
    const store = createConnectivityStore(false);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.set(false);
    unsubscribe();
    store.set(true);
    expect(listener).not.toHaveBeenCalled();
  });
});

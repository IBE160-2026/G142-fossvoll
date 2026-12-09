import { describe, expect, it, vi } from "vitest";
import { requestPersistentStorage } from "./persist";

describe("requestPersistentStorage", () => {
  it("asks once and reports a grant", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    expect(await requestPersistentStorage({ persist, persisted: vi.fn().mockResolvedValue(false) })).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("does not ask again when storage is already persisted", async () => {
    const persist = vi.fn();
    expect(await requestPersistentStorage({ persist, persisted: vi.fn().mockResolvedValue(true) })).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it("is silent when refused, missing or throwing", async () => {
    const persisted = vi.fn().mockResolvedValue(false);
    expect(await requestPersistentStorage({ persist: vi.fn().mockResolvedValue(false), persisted })).toBe(false);
    expect(await requestPersistentStorage(undefined)).toBe(false);
    expect(await requestPersistentStorage({} as StorageManager)).toBe(false);
    expect(await requestPersistentStorage({ persist: vi.fn().mockRejectedValue(new Error("x")), persisted })).toBe(false);
  });
});

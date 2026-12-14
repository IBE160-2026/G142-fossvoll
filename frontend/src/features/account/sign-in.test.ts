import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAccount } from "@/data/account";
import { db } from "@/data/db";
import { getDeviceSetting } from "@/data/device-settings";
import { saveEmail } from "@/data/onboarding";
import { listOutbox } from "@/data/outbox";
import { withEmptyDb } from "@/data/test-db";
import { ensureUserSettings } from "@/data/user-settings";
import { signIn } from "./sign-in";

withEmptyDb();
afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

/** The server: sign-in answers `login`, pull answers `pulled`, push accepts anything. */
function server(login: Response | (() => Response), pulled: unknown[] = []) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      if (url.includes("/identity/login")) return typeof login === "function" ? login() : login.clone();
      if (url.includes("/sync/push")) return json(200, { results: [] });
      return json(200, { records: pulled, cursor: pulled.length, more: false });
    }),
  );
  return calls;
}

const ok = json(200, { token: "jwt", user: { id: "u1", email: "john@example.no" } });

describe("signIn", () => {
  it("wrong credentials change nothing", async () => {
    server(json(401, { error: { code: "invalid_credentials", message: "x" } }));
    await saveEmail("john@example.no");
    expect(await signIn("john@example.no", "nope")).toBe("wrong");
    expect(await getDeviceSetting("authToken")).toBeNull();
    expect(await loadAccount()).toEqual({ state: "pending", email: "john@example.no" });
  });

  it("no connection or a server error is offline, and changes nothing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("x"))));
    expect(await signIn("john@example.no", "pw")).toBe("offline");
    server(json(503, { error: { code: "x", message: "x" } }));
    expect(await signIn("john@example.no", "pw")).toBe("offline");
    expect(await getDeviceSetting("authToken")).toBeNull();
  });

  it("a fresh device adopts the account: its seed is dropped and the account's plan completes onboarding", async () => {
    await ensureUserSettings();
    const remote = {
      id: "user-settings",
      type: "UserSettings",
      schemaVersion: 1,
      userId: "u1",
      updatedAt: "2020-01-01T00:00:00.000Z", // older than the local seed: it must still win
      deviceId: "phone",
      deletedAt: null,
      data: { timeZone: "Europe/Oslo", activeSplitId: "split-1", name: "Jens" },
      seq: 1,
    };
    server(ok, [remote]);
    expect(await signIn("john@example.no", "pw")).toBe("signed-in");
    expect(await db.userSettings.get("user-settings")).toMatchObject({ activeSplitId: "split-1", name: "Jens" });
    expect(await getDeviceSetting("onboardingCompleted")).toBe(true);
    expect(await listOutbox()).toEqual([]);
    expect(await getDeviceSetting("syncCursor")).toBe(1);
  });

  it("a device with its own data pushes it into the account and keeps it", async () => {
    await db.sets.put({ id: "mine" } as never);
    await db.outbox.add({
      id: "mine",
      type: "Set",
      schemaVersion: 1,
      updatedAt: "2026-12-14T09:00:00.000Z",
      deviceId: "d",
      deletedAt: null,
      data: {},
    });
    const calls = server(ok);
    expect(await signIn("john@example.no", "pw")).toBe("signed-in");
    expect(calls.some((c) => c.includes("/sync/push"))).toBe(true);
    expect(await listOutbox()).toEqual([]); // acknowledged by the server
    expect(await db.sets.get("mine")).toBeDefined();
  });

  it("never stores the password", async () => {
    server(ok);
    await signIn("john@example.no", "my-secret-password");
    const rows = JSON.stringify(await db.deviceSettings.toArray());
    expect(rows).not.toContain("my-secret-password");
  });
});

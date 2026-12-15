import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAccount, saveAccount } from "@/data/account";
import { getDeviceSetting } from "@/data/device-settings";
import { db } from "@/data/db";
import { withEmptyDb } from "@/data/test-db";
import { deleteMyAccount } from "./delete-account";

withEmptyDb();
afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const error = (status: number, code: string) => json(status, { error: { code, message: "x" } });

/** The server answers the one DELETE; returns what it was asked. */
function server(answer: Response | (() => Promise<Response>)) {
  const calls: { url: string; method: string | undefined; auth: string | null; body: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        method: init?.method,
        auth: new Headers(init?.headers).get("Authorization"),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return typeof answer === "function" ? answer() : answer.clone();
    }),
  );
  return calls;
}

async function phoneWithAccount(): Promise<void> {
  await saveAccount("john@example.no", "jwt", "u1");
  await db.sets.put({ id: "s1", updatedAt: "2026-12-15T08:00:00.000Z", deviceId: "d", deletedAt: null, schemaVersion: 1 } as never);
}

/** Nothing changed on the phone: the account, the token and the data are all still there. */
async function expectUntouched(): Promise<void> {
  expect(await loadAccount()).toMatchObject({ state: "account", email: "john@example.no" });
  expect(await getDeviceSetting("authToken")).toBe("jwt");
  expect(await db.sets.count()).toBe(1);
  expect(await db.outbox.count()).toBe(0);
}

describe("deleteMyAccount", () => {
  it("sends the password with the login, then leaves the account and keeps the data", async () => {
    await phoneWithAccount();
    const calls = server(new Response(null, { status: 204 }));
    expect(await deleteMyAccount("correct horse battery")).toBe("deleted");
    expect(calls).toEqual([
      { url: "/api/identity/account", method: "DELETE", auth: "Bearer jwt", body: { password: "correct horse battery" } },
    ]);
    expect(await loadAccount()).toEqual({ state: "none" });
    expect(await getDeviceSetting("authToken")).toBeNull();
    expect(await db.sets.count()).toBe(1);
    expect((await db.outbox.toArray()).map((e) => `${e.type}:${e.id}`)).toContain("Set:s1");
  });

  it("never stores the password", async () => {
    await phoneWithAccount();
    server(new Response(null, { status: 204 }));
    await deleteMyAccount("correct horse battery");
    const stored = JSON.stringify([await db.deviceSettings.toArray(), await db.outbox.toArray()]);
    expect(stored).not.toContain("correct horse battery");
  });

  it("a wrong password changes nothing and does not flag the login", async () => {
    await phoneWithAccount();
    server(error(401, "invalid_credentials"));
    expect(await deleteMyAccount("nope")).toBe("wrong");
    await expectUntouched();
    expect(await getDeviceSetting("authExpired")).toBeNull();
  });

  it("a login the server turns down is flagged as expired and changes nothing else", async () => {
    await phoneWithAccount();
    server(error(401, "unauthorized"));
    expect(await deleteMyAccount("pw")).toBe("expired");
    expect(await getDeviceSetting("authExpired")).toBe(true);
    expect(await getDeviceSetting("authToken")).toBe("jwt");
    expect(await db.sets.count()).toBe(1);
    expect(await db.outbox.count()).toBe(0);
  });

  it("too many tries is limited and changes nothing", async () => {
    await phoneWithAccount();
    server(error(429, "too_many_requests"));
    expect(await deleteMyAccount("pw")).toBe("limited");
    await expectUntouched();
  });

  it("a server error changes nothing", async () => {
    await phoneWithAccount();
    server(error(500, "internal"));
    expect(await deleteMyAccount("pw")).toBe("failed");
    await expectUntouched();
  });

  it("no connection changes nothing", async () => {
    await phoneWithAccount();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect(await deleteMyAccount("pw")).toBe("offline");
    await expectUntouched();
  });

  it("without a login there is nothing to ask", async () => {
    const calls = server(new Response(null, { status: 204 }));
    expect(await deleteMyAccount("pw")).toBe("expired");
    expect(calls).toEqual([]);
  });
});

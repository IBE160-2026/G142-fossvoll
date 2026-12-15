import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveAccount } from "@/data/account";
import { getDeviceSetting } from "@/data/device-settings";
import { db } from "@/data/db";
import { withEmptyDb } from "@/data/test-db";
import { downloadMyData, exportFileName } from "./download-data";

withEmptyDb();
afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const FILE = {
  format: "reproute-export",
  version: 1,
  exportedAt: "2026-12-15T08:30:00.000Z",
  account: { email: "john@example.no", createdAt: "2026-12-01T10:00:00.000Z" },
  records: [{ id: "s1", type: "Set", data: { kg: 60 } }],
};

/** The server: the export answers `exported`; sync pushes and pulls nothing. */
function server(exported: Response | (() => Promise<Response>)) {
  const calls: { url: string; auth: string | null }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, auth: new Headers(init?.headers).get("Authorization") });
      if (url.includes("/identity/export")) return typeof exported === "function" ? exported() : exported.clone();
      if (url.includes("/sync/push")) return json(200, { results: [] });
      return json(200, { records: [], cursor: 0, more: false });
    }),
  );
  return calls;
}

describe("downloadMyData", () => {
  it("syncs first, then saves the whole file under the day's name", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    const calls = server(json(200, FILE));
    const save = vi.fn();
    expect(await downloadMyData(save)).toBe("done");
    expect(calls.map((call) => call.url.split("?")[0])).toEqual([
      "/api/sync/pull",
      "/api/identity/export",
    ]);
    expect(calls[1].auth).toBe("Bearer jwt");
    expect(save).toHaveBeenCalledTimes(1);
    const [name, text] = save.mock.calls[0] as [string, string];
    expect(name).toBe("reproute-data-2026-12-15.json");
    expect(JSON.parse(text)).toEqual(FILE);
  });

  it("pushes what waits before it asks for the file", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    await db.outbox.add({ id: "s1", type: "Set", schemaVersion: 1, updatedAt: "2026-12-15T08:00:00.000Z", deviceId: "d", deletedAt: null, data: {} });
    const calls = server(json(200, FILE));
    expect(await downloadMyData(vi.fn())).toBe("done");
    expect(calls.map((call) => call.url.split("?")[0])).toEqual([
      "/api/sync/push",
      "/api/sync/pull",
      "/api/identity/export",
    ]);
  });

  it("says incomplete when changes could not be synced, but still saves", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    await db.outbox.add({ id: "s1", type: "Set", schemaVersion: 1, updatedAt: "2026-12-15T08:00:00.000Z", deviceId: "d", deletedAt: null, data: {} });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("/identity/export")) return json(200, FILE);
        throw new TypeError("offline during sync");
      }),
    );
    const save = vi.fn();
    expect(await downloadMyData(save)).toBe("incomplete");
    expect(save).toHaveBeenCalledTimes(1);
    expect(await db.outbox.count()).toBe(1);
  });

  it("no connection saves nothing and loses nothing", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("x"))));
    const save = vi.fn();
    expect(await downloadMyData(save)).toBe("offline");
    expect(save).not.toHaveBeenCalled();
  });

  it("a server error is a failure, too many downloads is limited", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    server(json(500, { error: { code: "internal", message: "x" } }));
    expect(await downloadMyData(vi.fn())).toBe("failed");
    server(json(429, { error: { code: "too_many_requests", message: "x" } }));
    expect(await downloadMyData(vi.fn())).toBe("limited");
  });

  it("a login the server turns down is flagged as expired", async () => {
    await saveAccount("john@example.no", "jwt", "u1");
    server(json(401, { error: { code: "unauthorized", message: "x" } }));
    const save = vi.fn();
    expect(await downloadMyData(save)).toBe("expired");
    expect(await getDeviceSetting("authExpired")).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it("without a login there is nothing to ask", async () => {
    const calls = server(json(200, FILE));
    expect(await downloadMyData(vi.fn())).toBe("expired");
    expect(calls).toEqual([]);
  });
});

describe("exportFileName", () => {
  it("is the day the server made the file", () => {
    expect(exportFileName("2026-01-02T23:59:59.999Z")).toBe("reproute-data-2026-01-02.json");
  });
});

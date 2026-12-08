import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "./db";
import { getDeviceId } from "./device";
import { getDeviceSetting, setDeviceSetting } from "./device-settings";
import { withEmptyDb } from "./test-db";

withEmptyDb();

describe("device-local settings", () => {
  it("stores sound and the invite flag locally, with no outbox entry", async () => {
    expect(await getDeviceSetting("sound")).toBeNull();
    await setDeviceSetting("sound", false);
    await setDeviceSetting("homeScreenInviteDismissed", true);
    expect(await getDeviceSetting("sound")).toBe(false);
    expect(await getDeviceSetting("homeScreenInviteDismissed")).toBe(true);
    expect(await db.outbox.count()).toBe(0);
  });

  it("never puts the device id in the outbox", async () => {
    await getDeviceId();
    expect(await db.outbox.count()).toBe(0);
  });
});

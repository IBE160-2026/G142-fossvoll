import type { Table } from "dexie";
import { db, type EditableRecord, type EditableType, type OutboxEntry } from "./db";
import { getDeviceSetting, setDeviceSetting, useDeviceSetting } from "./device-settings";
import { eventOutboxEntry, toOutboxEntry } from "./outbox";
import { tokenExpiresAt } from "@/rules/token";
import { ensureUserSettings } from "./user-settings";

/** Where the User's account stands on this device. */
export type AccountState =
  | { state: "loading" }
  | { state: "none" }
  | { state: "pending"; email: string }
  | { state: "account"; email: string; expired: boolean; dismissed: boolean }
  /** Logged out: the data stays, and only the same account can sign in again. */
  | { state: "signed-out"; email: string };

/**
 * Stores the account the server just made: the token, the email and the account id, in one
 * transaction, and clears the pending email. `nextStep` also moves onboarding on (Step 1
 * online). The password is never passed in here, so it can never be stored.
 */
export async function saveAccount(email: string, token: string, accountId: string, nextStep?: number): Promise<void> {
  await db.transaction("rw", db.deviceSettings, async () => {
    await setDeviceSetting("authToken", token);
    await setDeviceSetting("accountEmail", email);
    await setDeviceSetting("accountId", accountId);
    await setDeviceSetting("pendingEmail", "");
    if (nextStep !== undefined) await setDeviceSetting("onboardingStep", nextStep);
  });
}

/**
 * A fresh device: at onboarding Step 1 with nothing of its own, so its only data is the default
 * `user-settings` (and that row's outbox entry). Signing in there adopts the account instead of
 * merging with it.
 */
export async function isFreshDevice(): Promise<boolean> {
  const [step, completed] = await Promise.all([
    getDeviceSetting("onboardingStep"),
    getDeviceSetting("onboardingCompleted"),
  ]);
  if (completed === true || (step ?? 1) > 1) return false;
  const counts = await Promise.all([
    db.events.count(),
    db.sets.count(),
    db.splits.count(),
    db.workouts.count(),
    db.buddyLook.count(),
    db.roomColors.count(),
  ]);
  return counts.every((n) => n === 0);
}

/**
 * Stores a sign-in: the token, email and account id, no pending email, and the expired flag
 * cleared. The pull cursor belongs to an account: it stays for the account this device already
 * had (so signing in again after an expiry resumes where it stopped) and restarts at 0 for any
 * other. With `adopt` (a fresh device) it also drops the default `user-settings` and its outbox
 * entry, so the account's settings win and nothing from the seed is pushed over them. Without
 * it the device keeps its data and the outbox: the sync pushes everything into the account and
 * pulls the account's records. The password is never passed in.
 */
export async function saveSignIn(
  email: string,
  token: string,
  { adopt, accountId }: { adopt: boolean; accountId: string },
): Promise<void> {
  await db.transaction("rw", [db.deviceSettings, db.userSettings, db.outbox], async () => {
    const sameAccount = (await getDeviceSetting("accountId")) === accountId;
    await setDeviceSetting("authToken", token);
    await setDeviceSetting("accountEmail", email);
    await setDeviceSetting("accountId", accountId);
    await setDeviceSetting("pendingEmail", "");
    await setDeviceSetting("authExpired", false);
    await setDeviceSetting("expiredDismissed", false);
    if (!sameAccount) await setDeviceSetting("syncCursor", 0);
    if (adopt) {
      await db.outbox.clear();
      await db.userSettings.clear();
    }
  });
}

/**
 * After a fresh device has pulled the account: makes sure `user-settings` exists (an empty
 * account has none) and says whether the account already had a plan. With one, onboarding is
 * done on this device; without, it goes on at Step 2.
 */
export async function finishAdoption(): Promise<"plan" | "empty"> {
  const settings = await ensureUserSettings();
  if (settings.activeSplitId) {
    await setDeviceSetting("onboardingCompleted", true);
    return "plan";
  }
  await setDeviceSetting("onboardingStep", 2);
  return "empty";
}

/** The account state once, for code that is not a component. */
export async function loadAccount(): Promise<AccountState> {
  const [token, accountEmail, accountId, pendingEmail, expired, dismissed] = await Promise.all([
    getDeviceSetting("authToken"),
    getDeviceSetting("accountEmail"),
    getDeviceSetting("accountId"),
    getDeviceSetting("pendingEmail"),
    getDeviceSetting("authExpired"),
    getDeviceSetting("expiredDismissed"),
  ]);
  return accountOf({ token, accountEmail, accountId, pendingEmail, expired, dismissed });
}

interface AccountRows {
  token: string | null;
  accountEmail: string | null;
  accountId: string | null;
  pendingEmail: string | null;
  expired: boolean | null;
  dismissed: boolean | null;
}

function accountOf({ token, accountEmail, accountId, pendingEmail, expired, dismissed }: AccountRows): AccountState {
  if (token && accountEmail) return { state: "account", email: accountEmail, expired: expired === true, dismissed: dismissed === true };
  if (accountId && accountEmail) return { state: "signed-out", email: accountEmail };
  if (pendingEmail) return { state: "pending", email: pendingEmail };
  return { state: "none" };
}

/** Live account state: `loading` until the device settings are read. */
export function useAccount(): AccountState {
  const token = useDeviceSetting("authToken");
  const accountEmail = useDeviceSetting("accountEmail");
  const accountId = useDeviceSetting("accountId");
  const pendingEmail = useDeviceSetting("pendingEmail");
  const expired = useDeviceSetting("authExpired");
  const dismissed = useDeviceSetting("expiredDismissed");
  if ([token, accountEmail, accountId, pendingEmail, expired, dismissed].includes(undefined as never)) return { state: "loading" };
  return accountOf({
    token: token ?? null,
    accountEmail: accountEmail ?? null,
    accountId: accountId ?? null,
    pendingEmail: pendingEmail ?? null,
    expired: expired ?? null,
    dismissed: dismissed ?? null,
  });
}

/**
 * The login the sync may use, or `null` while it may not: no account, a flagged expiry, or a
 * token whose own `exp` has passed (that one is flagged here, before any request).
 */
export async function usableToken(now: number = Date.now()): Promise<string | null> {
  const [token, expired] = await Promise.all([getDeviceSetting("authToken"), getDeviceSetting("authExpired")]);
  if (!token || expired === true) return null;
  const expiresAt = tokenExpiresAt(token);
  if (expiresAt !== undefined && expiresAt <= now) {
    await markAuthExpired();
    return null;
  }
  return token;
}

/** The server turned the login down (or it ran out): sync pauses until the User signs in again. */
export async function markAuthExpired(): Promise<void> {
  await db.transaction("rw", db.deviceSettings, async () => {
    // A late refusal on a phone that has just left its account must not flag a login it no longer has.
    if (!(await getDeviceSetting("authToken"))) return;
    if ((await getDeviceSetting("authExpired")) === true) return;
    await setDeviceSetting("authExpired", true);
    // A new expiry gets its question again, even if an earlier one was declined.
    await setDeviceSetting("expiredDismissed", false);
  });
}

/** "Ikke nå" on Buddy's question: remembered until the next sign-in. */
export async function dismissExpiredAsk(): Promise<void> {
  await setDeviceSetting("expiredDismissed", true);
}

/**
 * Logs out: the token and the expired flags go; the account id and email stay, with every
 * local record, so this phone keeps working and only the same account can sign in on it.
 */
export async function signOut(): Promise<void> {
  await db.transaction("rw", db.deviceSettings, async () => {
    await db.deviceSettings.bulkDelete(["authToken", "authExpired", "expiredDismissed"]);
  });
}

/**
 * Removes everything this device holds: every record, the outbox and every device setting but
 * the device's own id. Nothing can be undone, and changes not yet pushed are gone.
 */
export async function removeLocalData(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) {
      if (table.name === "deviceSettings") await db.deviceSettings.where("key").notEqual("deviceId").delete();
      else await table.clear();
    }
  });
}

/**
 * The server has deleted the account: this phone has no account and no token any more but keeps
 * every record. Everything is queued in the outbox again (tombstones and events too, once each,
 * in the order they were made), so an account made or signed into later backs up the whole
 * history. The pull cursor goes too: it belonged to the deleted account.
 */
export async function leaveDeletedAccount(): Promise<void> {
  const tables: [EditableType, Table<EditableRecord, string>][] = [
    ["UserSettings", db.userSettings as unknown as Table<EditableRecord, string>],
    ["BuddyLook", db.buddyLook as unknown as Table<EditableRecord, string>],
    ["RoomColors", db.roomColors as unknown as Table<EditableRecord, string>],
    ["Split", db.splits as unknown as Table<EditableRecord, string>],
    ["Workout", db.workouts as unknown as Table<EditableRecord, string>],
    ["Set", db.sets as unknown as Table<EditableRecord, string>],
  ];
  await db.transaction("rw", [db.deviceSettings, db.outbox, db.events, ...tables.map(([, table]) => table)], async () => {
    const entries: OutboxEntry[] = [];
    for (const [type, table] of tables) {
      for (const record of await table.toArray()) entries.push(toOutboxEntry(type, record));
    }
    for (const event of await db.events.toArray()) entries.push(eventOutboxEntry(event));
    entries.sort((a, b) => (a.updatedAt < b.updatedAt ? -1 : a.updatedAt > b.updatedAt ? 1 : 0));
    await db.outbox.clear();
    await db.outbox.bulkAdd(entries);
    await db.deviceSettings.bulkDelete([
      "authToken",
      "authExpired",
      "expiredDismissed",
      "accountEmail",
      "accountId",
      "pendingEmail",
      "syncCursor",
      "lastSyncedAt",
    ]);
  });
}

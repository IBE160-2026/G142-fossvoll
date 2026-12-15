// The browser side of Buddy's Monday greeting: what this device can do, asking for permission
// (only ever from a tap), and keeping this device's push subscription in step with the account.
import { fetchPushConfig, sendSubscription, sendUnsubscribe } from "@/api/push";
import { getDeviceSetting, setDeviceSetting } from "@/data/device-settings";
import { shouldInviteToHomeScreen } from "@/features/app/platform";

/** `ok`: can subscribe. `ios-install`: iPhone Safari, works only from the Home Screen. */
export type PushSupport = "ok" | "ios-install" | "unsupported";
export type Permission = NotificationPermission | "unsupported";

const SERVICE_WORKER_WAIT_MS = 8000;

export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
  return shouldInviteToHomeScreen() ? "ios-install" : "unsupported";
}

export function notificationPermission(): Permission {
  return typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported";
}

const listeners = new Set<() => void>();

/** For `useSyncExternalStore`: re-reads the permission when the browser or this module changes it. */
export function subscribePermission(onChange: () => void): () => void {
  listeners.add(onChange);
  let status: PermissionStatus | undefined;
  let closed = false;
  navigator.permissions
    ?.query({ name: "notifications" })
    .then((s) => {
      if (closed) return;
      status = s;
      s.onchange = onChange;
    })
    .catch(() => undefined);
  return () => {
    closed = true;
    listeners.delete(onChange);
    if (status) status.onchange = null;
  };
}

const emitPermission = () => listeners.forEach((l) => l());

/** The browser's permission prompt. Call only from a tap. "granted", else not. */
export async function askPermission(): Promise<Permission> {
  if (notificationPermission() === "unsupported") return "unsupported";
  try {
    return await Notification.requestPermission();
  } finally {
    emitPermission();
  }
}

/** URL-safe base64 to the bytes `subscribe` wants. */
export function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const padded = (key + "=".repeat((4 - (key.length % 4)) % 4)).replaceAll("-", "+").replaceAll("_", "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

const sameBytes = (a: ArrayBuffer | null | undefined, b: Uint8Array) =>
  !!a && a.byteLength === b.length && new Uint8Array(a).every((v, i) => v === b[i]);

/** The service worker registration, or `undefined` when there is none (a dev build, no worker). */
async function registration(): Promise<ServiceWorkerRegistration | undefined> {
  const wait = new Promise<undefined>((resolve) => setTimeout(resolve, SERVICE_WORKER_WAIT_MS));
  return Promise.race([navigator.serviceWorker.ready, wait]);
}

/**
 * Makes sure this device has a push subscription and that the server knows it for this account.
 * Needs the permission to be granted already. Does nothing when the server already holds this
 * exact subscription.
 */
export async function registerDevice(token: string): Promise<boolean> {
  const reg = await registration();
  if (!reg) return false;
  const config = await fetchPushConfig();
  const key = keyBytes(config.publicKey);
  let subscription = await reg.pushManager.getSubscription();
  // A subscription made for another server key (e.g. the mock one) cannot be used for this one.
  if (subscription && !sameBytes(subscription.options?.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const json = subscription.toJSON();
  const accountId = (await getDeviceSetting("accountId")) ?? "";
  const registered = `${accountId}:${subscription.endpoint}`;
  if ((await getDeviceSetting("pushRegistered")) === registered) return true;
  await sendSubscription(token, json);
  await setDeviceSetting("pushRegistered", registered);
  return true;
}

/** Drops this device's subscription, here and (when there is a login and a connection) on the server. */
export async function unregisterDevice(token: string | null): Promise<void> {
  const reg = await registration();
  const subscription = await reg?.pushManager.getSubscription();
  if (!subscription) return;
  if (token) await sendUnsubscribe(token, subscription.endpoint).catch(() => undefined);
  await subscription.unsubscribe();
  await setDeviceSetting("pushRegistered", "");
}

/** Whether this browser holds a subscription (so an opt-out knows there is something to drop). */
export async function hasSubscription(): Promise<boolean> {
  if (pushSupport() !== "ok") return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(await reg?.pushManager.getSubscription());
}

import { getJson, postJson } from "./client";

/** What a browser needs to subscribe. `mock` means the server sends nothing real (no VAPID keys). */
export interface PushConfig {
  mode: "vapid" | "mock";
  /** The VAPID application server key, URL-safe base64. */
  publicKey: string;
}

/** The subscription as a browser gives it (`PushSubscription.toJSON()`). */
export interface SubscriptionJson {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
}

export function fetchPushConfig(): Promise<PushConfig> {
  return getJson<PushConfig>("/api/push/config");
}

/** Tells the server this device takes the Monday greeting. Idempotent. */
export async function sendSubscription(token: string, subscription: SubscriptionJson): Promise<void> {
  await postJson<void>("/api/push/subscribe", subscription, token);
}

/** Tells the server this device no longer takes it. */
export async function sendUnsubscribe(token: string, endpoint: string): Promise<void> {
  await postJson<void>("/api/push/unsubscribe", { endpoint }, token);
}

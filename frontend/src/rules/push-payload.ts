// What the service worker shows for a push. Pure, so Vitest covers it; the worker imports it
// by a relative path because its bundle has no `@/` alias. The server sends `{ title, body, url }`
// and nothing else: the weekly greeting is the only push there is.
import buddy from "../../../content/buddy.nb.json";

export interface Notice {
  title: string;
  options: {
    body: string;
    icon: string;
    badge: string;
    /** One greeting per Week replaces itself instead of piling up. */
    tag: string;
    data: { url: string };
  };
}

const FALLBACK_TITLE = buddy.lines.find((l) => l.category === "weekly-greeting-title")?.text ?? "Buddy";
const FALLBACK_BODY = buddy.lines.find((l) => l.category === "weekly-greeting")?.text ?? "";

const text = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value : undefined);

/** A same-origin path only: a push can never send the User to another site. */
const safePath = (value: unknown): string => {
  const url = text(value);
  return url && url.startsWith("/") && !url.startsWith("//") ? url : "/";
};

/** The notification for a push's data. A browser must show something for every push, so a
 * missing or broken payload still gives Buddy's first reviewed greeting. */
export function noticeFrom(raw: string | undefined): Notice {
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") data = parsed as Record<string, unknown>;
  } catch {
    // Not JSON: use the fallback.
  }
  return {
    title: text(data.title) ?? FALLBACK_TITLE,
    options: {
      body: text(data.body) ?? FALLBACK_BODY,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: "weekly-greeting",
      data: { url: safePath(data.url) },
    },
  };
}

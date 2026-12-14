import { afterEach, describe, expect, it, vi } from "vitest";
import { isDeadLink, requestResetLink, setNewPassword } from "./password-reset";

afterEach(() => vi.unstubAllGlobals());

const answer = (status: number, body: unknown) => {
  const fetch = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const error = (status: number, code: string) => answer(status, { error: { code, message: "x" } });
const offline = () => vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("x"))));

describe("requestResetLink", () => {
  it("sends the email and says sent on 202", async () => {
    const fetch = answer(202, { status: "accepted" });
    expect(await requestResetLink("john@example.no")).toBe("sent");
    expect(fetch).toHaveBeenCalledWith(
      "/api/identity/forgot",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ email: "john@example.no" }) }),
    );
  });

  it("says sent whatever else the server answers about the email", async () => {
    error(422, "validation_error");
    expect(await requestResetLink("john@example.no")).toBe("sent");
  });

  it("too many requests is limited", async () => {
    error(429, "too_many_requests");
    expect(await requestResetLink("john@example.no")).toBe("limited");
  });

  it("no connection or a server error is offline", async () => {
    offline();
    expect(await requestResetLink("john@example.no")).toBe("offline");
    error(503, "x");
    expect(await requestResetLink("john@example.no")).toBe("offline");
  });
});

describe("isDeadLink", () => {
  it("only the server's dead-link answer makes a link dead", async () => {
    error(400, "reset_link_invalid");
    expect(await isDeadLink("t")).toBe(true);
    answer(200, { status: "ok" });
    expect(await isDeadLink("t")).toBe(false);
    error(429, "too_many_requests");
    expect(await isDeadLink("t")).toBe(false);
    error(500, "internal_error");
    expect(await isDeadLink("t")).toBe(false);
    offline();
    expect(await isDeadLink("t")).toBe(false);
  });
});

describe("setNewPassword", () => {
  it.each([
    [400, "reset_link_invalid", "dead"],
    [422, "validation_error", "invalid"],
    [429, "too_many_requests", "limited"],
    [500, "internal_error", "offline"],
  ])("%i %s is %s", async (status, code, result) => {
    error(status, code);
    expect(await setNewPassword("t", "long enough")).toBe(result);
  });

  it("sends the token and password, and says done", async () => {
    const fetch = answer(200, { status: "ok" });
    expect(await setNewPassword("t", "long enough")).toBe("done");
    expect(fetch).toHaveBeenCalledWith(
      "/api/identity/reset",
      expect.objectContaining({ body: JSON.stringify({ token: "t", password: "long enough" }) }),
    );
  });

  it("no connection is offline", async () => {
    offline();
    expect(await setNewPassword("t", "long enough")).toBe("offline");
  });
});

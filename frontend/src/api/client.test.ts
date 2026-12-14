import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, postJson } from "./client";
import { register } from "./identity";

afterEach(() => vi.unstubAllGlobals());

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

describe("postJson", () => {
  it("returns the JSON answer", async () => {
    answer(201, { token: "t", user: { id: "1", email: "a@b.no" } });
    expect(await register("a@b.no", "12345678")).toEqual({ token: "t", user: { id: "1", email: "a@b.no" } });
  });

  it("sends JSON to the path and never logs the body", async () => {
    const log = vi.spyOn(console, "error");
    answer(201, {});
    await postJson("/api/x", { password: "secret-pass" });
    const [path, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(path).toBe("/api/x");
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(log).not.toHaveBeenCalled();
  });

  it("accepts an answer with no body (204)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    expect(await postJson("/api/x", {})).toBeUndefined();
  });

  it("reads the error shape", async () => {
    answer(409, { error: { code: "email_taken", message: "in use" } });
    const error = await register("a@b.no", "12345678").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "email_taken", status: 409, unavailable: false });
  });

  it("treats a fetch failure as network (unavailable)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    const error = await register("a@b.no", "12345678").catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "network", status: 0, unavailable: true });
  });

  it("treats a 5xx, even without a JSON body, as unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad gateway", { status: 502 })));
    const error = await register("a@b.no", "12345678").catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "http_error", status: 502, unavailable: true });
  });
});

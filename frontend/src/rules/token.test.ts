import { describe, expect, it } from "vitest";
import { tokenExpiresAt } from "./token";

const jwt = (claims: object) => {
  const part = (value: object) => btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${part({ alg: "HS256", typ: "JWT" })}.${part(claims)}.signature`;
};

describe("tokenExpiresAt", () => {
  it("reads exp in milliseconds", () => {
    expect(tokenExpiresAt(jwt({ sub: "u", exp: 1_800_000_000 }))).toBe(1_800_000_000_000);
  });
  it("copes with url-safe base64 and missing padding", () => {
    expect(tokenExpiresAt(jwt({ sub: "ø??>>", exp: 5 }))).toBe(5000);
  });
  it.each(["", "not-a-token", "a.b", "a.%%%.c", jwt({ sub: "u" }), jwt({ exp: "soon" }), "e2e.fake.token"])(
    "is undefined for %s",
    (token) => {
      expect(tokenExpiresAt(token)).toBeUndefined();
    },
  );
});

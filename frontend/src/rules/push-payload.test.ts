import { describe, expect, it } from "vitest";
import { noticeFrom } from "./push-payload";

describe("noticeFrom", () => {
  it("shows the server's title and body", () => {
    const notice = noticeFrom(JSON.stringify({ title: "Buddy", body: "Ny uke! Buddy har vannflaska klar.", url: "/" }));
    expect(notice.title).toBe("Buddy");
    expect(notice.options.body).toBe("Ny uke! Buddy har vannflaska klar.");
    expect(notice.options.tag).toBe("weekly-greeting");
    expect(notice.options.data.url).toBe("/");
  });

  it.each([undefined, "", "not json", "null", "[]", "{}", JSON.stringify({ body: 5 })])(
    "still shows Buddy's reviewed greeting for %j",
    (raw) => {
      const notice = noticeFrom(raw);
      expect(notice.title).toBe("Buddy");
      expect(notice.options.body).toBe("Ny uke! Buddy har vannflaska klar.");
    },
  );

  it("only ever opens a path on this site", () => {
    for (const url of ["https://evil.example", "//evil.example", "javascript:alert(1)", 5, undefined]) {
      expect(noticeFrom(JSON.stringify({ title: "a", body: "b", url })).options.data.url).toBe("/");
    }
    expect(noticeFrom(JSON.stringify({ title: "a", body: "b", url: "/fremgang" })).options.data.url).toBe("/fremgang");
  });
});

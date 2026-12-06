import { describe, expect, it } from "vitest";
import { moodleResultSchema, ssoPayload, timestampFresh } from "@/lib/eth";
import { buildSsoUrl, sign, signatureMatches } from "@/lib/eth.server";

describe("ETH / Moodle bridge", () => {
  it("accepts only results signed with the shared secret", () => {
    const body = '{"a":1}';
    const sig = sign("s3cret", `100.${body}`);
    expect(signatureMatches("s3cret", `100.${body}`, sig)).toBe(true);
    expect(signatureMatches("other", `100.${body}`, sig)).toBe(false);
    expect(signatureMatches("s3cret", `100.{"a":2}`, sig)).toBe(false);
  });
  it("rejects stale or future timestamps (replay guard)", () => {
    expect(timestampFresh(1000, 1200)).toBe(true);
    expect(timestampFresh(1000, 1400)).toBe(false);
    expect(timestampFresh(Number.NaN, 1000)).toBe(false);
  });
  it("signs the SSO launch over email, reference, student and time", () => {
    const p = { email: "Kid@Example.com", ref: "course/view.php?id=4", studentId: "abc", ts: 5 };
    const url = new URL(buildSsoUrl("https://moodle.example.org", "k", p));
    expect(url.searchParams.get("sig")).toBe(sign("k", ssoPayload(p)));
    expect(url.searchParams.get("email")).toBe("kid@example.com");
  });
  it("requires a student and week id on results", () => {
    expect(moodleResultSchema.safeParse({ lesson_id: "x", external_ref: "q", attempt_id: "1" }).success).toBe(false);
  });
});

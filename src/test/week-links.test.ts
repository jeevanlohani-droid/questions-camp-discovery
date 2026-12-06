import { describe, expect, it } from "vitest";
import { isSecureLink } from "@/lib/week-links";
describe("week links", () => {
  it("accepts only https links", () => {
    expect(isSecureLink("https://zoom.us/j/123")).toBe(true);
    expect(isSecureLink("http://zoom.us/j/123")).toBe(false);
    expect(isSecureLink("javascript:alert(1)")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { validWorksheetClaim } from "@/lib/student-learning";
describe("Truth Test submission", () => {
  it("requires a real claim before submitting work", () => {
    expect(validWorksheetClaim("")).toBe(false);
    expect(validWorksheetClaim("   ")).toBe(false);
    expect(validWorksheetClaim("Three measurements help test my claim.")).toBe(true);
  });
  it("keeps worksheet claims within the saved answer limit", () => {
    expect(validWorksheetClaim("a".repeat(2000))).toBe(true);
    expect(validWorksheetClaim("a".repeat(2001))).toBe(false);
  });
});

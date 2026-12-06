import { describe, expect, it } from "vitest";
import { canUseDaVinci } from "@/lib/davinci-access";

describe("DaVinci enrolled-student-only rule", () => {
  it("allows an enrolled student in their own student account", () => {
    expect(canUseDaVinci(true, true, "student")).toBe(true);
  });
  it("rejects standalone and non-enrolled children even with a student report", () => {
    expect(canUseDaVinci(false, true, "student")).toBe(false);
  });
  it("rejects parents and teachers even for an enrolled child", () => {
    expect(canUseDaVinci(true, false, "student")).toBe(false);
  });
  it("rejects parent-observer DaVinci requests from every account", () => {
    expect(canUseDaVinci(true, true, "parent")).toBe(false);
    expect(canUseDaVinci(true, false, "parent")).toBe(false);
  });
});

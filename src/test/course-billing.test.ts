import { describe, expect, it } from "vitest";
import { effectiveMonthlyCents, testTierPriceKey } from "@/lib/course-billing";

describe("per-course test pricing", () => {
  it("uses the test amount only in test payments", () => {
    expect(effectiveMonthlyCents({ monthly_cents: 12000, sandbox_monthly_cents: 12500 }, "sandbox")).toBe(12500);
    expect(effectiveMonthlyCents({ monthly_cents: 12000, sandbox_monthly_cents: 12500 }, "live")).toBe(12000);
  });
  it("keeps each level and modality on its own Stripe price key", () => expect(testTierPriceKey(2, "in_person")).toBe("course_l2_in_person_monthly"));
});

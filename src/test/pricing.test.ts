import { describe, expect, it } from "vitest";
import { COMPASS_PRICE_CENTS, courseTier, courseAvailable, coursePriceId, storedCourseTier, monthlyCentsFromInput, matchesCoursePrice } from "@/lib/pricing";

describe("official course pricing", () => {
  it("charges virtual L1 $80 monthly for 3 months", () => {
    expect(courseTier(1, "online")).toEqual({ monthlyCents: 8000, months: 3 });
  });
  it("charges in-person L1 $120 monthly for 4 months", () => {
    expect(courseTier(1, "in_person")).toEqual({ monthlyCents: 12000, months: 4 });
  });
  it("charges virtual L2 $90 monthly for 3 months", () => {
    expect(courseTier(2, "online")).toEqual({ monthlyCents: 9000, months: 3 });
  });
  it("charges in-person L2 $120 monthly for 3 months", () => {
    expect(courseTier(2, "in_person")).toEqual({ monthlyCents: 12000, months: 3 });
  });
  it.each([3, 4, 5])("charges virtual L%i $90 monthly for 3 months", (level) => {
    expect(courseTier(level, "online")).toEqual({ monthlyCents: 9000, months: 3 });
  });
  it.each([3, 4, 5])("charges in-person L%i $120 monthly for 3 months", (level) => {
    expect(courseTier(level, "in_person")).toEqual({ monthlyCents: 12000, months: 3 });
  });
  it("charges $25 once for Compass", () => expect(COMPASS_PRICE_CENTS).toBe(2500));
  it("leaves unsupported modalities unpriced for request fallback", () => expect(courseTier(1, "hybrid")).toBeNull());
  it("marks any course without a published session Coming Soon", () => expect(courseAvailable(3, 2, "online", false)).toBe(false));
  it("makes a course available once a session is published", () => expect(courseAvailable(5, 3, "in_person", true)).toBe(true));
  it("keeps unscheduled advanced courses unavailable", () => expect(courseAvailable(5, 3, "online", false)).toBe(false));
});

describe("checkout price selection", () => {
  it("bills virtual L1 at its virtual price", () => expect(coursePriceId(1, "online")).toBe("course_virtual_l1_monthly"));
  it("uses the shared virtual price key for L2–L5", () => expect(coursePriceId(4, "online")).toBe("course_virtual_monthly"));
  it("bills in-person at the $120 price", () => expect(coursePriceId(1, "in_person")).toBe("course_in_person_monthly"));
  it("falls back to a request for hybrid", () => expect(coursePriceId(2, "hybrid")).toBeNull());
});

describe("editable catalogue tiers", () => {
  it("uses the saved level/modality amount rather than seeded defaults", () => {
    expect(storedCourseTier([{ level_number: 1, modality: "online", monthly_cents: 8500, months: 3 }], 1, "online")).toEqual({ monthlyCents: 8500, months: 3 });
  });
  it("leaves an absent tier unpriced instead of inventing an amount", () => {
    expect(storedCourseTier([], 1, "online")).toBeNull();
  });
  it("converts dollar input to exact integer cents", () => {
    expect(monthlyCentsFromInput("85.25")).toBe(8525);
  });
  it("rejects invalid, nonpositive, or fractional-cent prices", () => {
    for (const value of ["0", "-1", "1.001", "", "NaN"]) expect(() => monthlyCentsFromInput(value)).toThrow();
  });
  it("refuses the unchanged $80 Stripe amount when the saved tier is $85", () => {
    expect(matchesCoursePrice({ active: true, currency: "usd", unit_amount: 8000, recurring: { interval: "month", interval_count: 1 } }, 8500)).toBe(false);
  });
  it("allows matching active monthly USD Stripe prices", () => {
    expect(matchesCoursePrice({ active: true, currency: "usd", unit_amount: 8000, recurring: { interval: "month", interval_count: 1 } }, 8000)).toBe(true);
  });
});

describe("who families pay by card", () => {
  it("allows card checkout only for QC-direct virtual courses", async () => {
    const { qcCardCheckoutAllowed } = await import("@/lib/pricing");
    expect(qcCardCheckoutAllowed("online", false)).toBe(true);
    expect(qcCardCheckoutAllowed("online", true)).toBe(false);
    expect(qcCardCheckoutAllowed("in_person", true)).toBe(false);
    expect(qcCardCheckoutAllowed("in_person", false)).toBe(false);
  });
});

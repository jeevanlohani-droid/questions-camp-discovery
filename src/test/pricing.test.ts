import { describe, expect, it } from "vitest";
import { COMPASS_PRICE_CENTS, courseTier, courseAvailable, coursePriceId } from "@/lib/pricing";

describe("official course pricing", () => {
  it("charges virtual L1 $80 monthly for 3 months", () => expect(courseTier(1, "online")).toEqual({ monthlyCents: 8000, months: 3 }));
  it("charges in-person L1 $120 monthly for 4 months", () => expect(courseTier(1, "in_person")).toEqual({ monthlyCents: 12000, months: 4 }));
  it("charges virtual L2 $90 monthly for 3 months", () => expect(courseTier(2, "online")).toEqual({ monthlyCents: 9000, months: 3 }));
  it("charges in-person L2 $120 monthly for 3 months", () => expect(courseTier(2, "in_person")).toEqual({ monthlyCents: 12000, months: 3 }));
  it("charges virtual Storytelling $90 monthly for 3 months", () => expect(courseTier(3, "online")).toEqual({ monthlyCents: 9000, months: 3 }));
  it.each([3, 4, 5])("uses the advanced tiers for level %i", (level) => {
    expect(courseTier(level, "online")).toEqual({ monthlyCents: 9000, months: 3 });
    expect(courseTier(level, "in_person")).toEqual({ monthlyCents: 12000, months: 3 });
  });
  it("charges $25 once for Compass", () => expect(COMPASS_PRICE_CENTS).toBe(2500));
  it("leaves unsupported modalities unpriced for request fallback", () => expect(courseTier(1, "hybrid")).toBeNull());
  it("marks any course without a published session Coming Soon", () => expect(courseAvailable(3, 2, "online", false)).toBe(false));
  it("makes a course available once a session is published", () => expect(courseAvailable(5, 3, "in_person", true)).toBe(true));
  it("keeps unscheduled advanced courses unavailable", () => expect(courseAvailable(5, 3, "online", false)).toBe(false));
});
describe("checkout price selection", () => {
  it("bills virtual L1 at the $80 price", () => expect(coursePriceId(1, "online")).toBe("course_virtual_l1_monthly"));
  it("bills virtual L2–L5 at the $90 price", () => expect(coursePriceId(4, "online")).toBe("course_virtual_monthly"));
  it("bills in-person at the $120 price", () => expect(coursePriceId(1, "in_person")).toBe("course_in_person_monthly"));
  it("falls back to a request for hybrid", () => expect(coursePriceId(2, "hybrid")).toBeNull());
});

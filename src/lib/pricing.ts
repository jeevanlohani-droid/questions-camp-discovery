export type Modality = "online" | "in_person";
export const COMPASS_PRICE_CENTS = 2500;

/** Canonical program tiers; mirrored by public.program_pricing for trusted checkout. */
export function courseTier(level: number, modality: string) {
  if (!Number.isInteger(level) || level < 1 || level > 5 || (modality !== "online" && modality !== "in_person")) return null;
  return {
    monthlyCents: modality === "in_person" ? 12000 : level === 1 ? 8000 : 9000,
    months: level === 1 && modality === "in_person" ? 4 : 3,
  };
}

export function monthlyPrice(cents: number, months: number) {
  return `$${cents / 100}/month · ${months} months`;
}

export function courseAvailable(level: number, position: number, modality: string, hasPublishedSession: boolean) {
  void level; void position; void modality;
  return hasPublishedSession;
}
export const COMPASS_PRICE_ID = "curiosity_compass_once";

/** Checkout price lookup key for a course tier; null means use the booking-request fallback. */
export function coursePriceId(level: number, modality: string) {
  if (!courseTier(level, modality)) return null;
  if (modality === "in_person") return "course_in_person_monthly";
  return level === 1 ? "course_virtual_l1_monthly" : "course_virtual_monthly";
}

export type Modality = "online" | "in_person";
export const COMPASS_PRICE_CENTS = 2500;
export type ProgramPrice = { level_number: number; modality: string; monthly_cents: number; months: number };

export function storedCourseTier(prices: ProgramPrice[], level: number, modality: string) {
  const tier = prices.find((p) => p.level_number === level && p.modality === modality);
  return tier ? { monthlyCents: tier.monthly_cents, months: tier.months } : null;
}

export function monthlyCentsFromInput(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) throw new Error("Enter a monthly price with at most two decimal places.");
  const cents = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 2147483647) throw new Error("Monthly price must be greater than zero and within the supported range.");
  return cents;
}

/** Refuse checkout when the saved catalogue tier and unchanged Stripe price diverge. */
export function matchesCoursePrice(price: { active: boolean; currency: string; unit_amount: number | null; recurring: { interval: string; interval_count: number } | null }, monthlyCents: number) {
  return price.active && price.currency === "usd" && price.unit_amount === monthlyCents && price.recurring?.interval === "month" && price.recurring.interval_count === 1;
}

/** Standard course terms; live displays and checkout use public.program_pricing. */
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

/** Families pay QC by card only for QC-direct virtual courses (and the Compass); centers bill their own families. */
export function qcCardCheckoutAllowed(modality: string, providerIsCenter: boolean) {
  return modality === "online" && !providerIsCenter;
}

/** Checkout price lookup key for a course tier; null means use the booking-request fallback. */
export function coursePriceId(level: number, modality: string) {
  if (!courseTier(level, modality)) return null;
  if (modality === "in_person") return "course_in_person_monthly";
  return level === 1 ? "course_virtual_l1_monthly" : "course_virtual_monthly";
}

export function testTierPriceKey(level: number, modality: string) {
  if (!Number.isInteger(level) || level < 1 || level > 5 || !["online", "in_person"].includes(modality)) throw new Error("Invalid course tier");
  return `course_l${level}_${modality}_monthly`;
}

export function effectiveMonthlyCents(tier: { monthly_cents: number; sandbox_monthly_cents?: number | null }, environment: "sandbox" | "live") {
  return environment === "sandbox" ? tier.sandbox_monthly_cents ?? tier.monthly_cents : tier.monthly_cents;
}

export const PRICE_CHANGE_CONFIRMATION = "New price applies to new course enrolments only. Current families keep their enrolled course price for its whole run; their next course uses its then-current price.";


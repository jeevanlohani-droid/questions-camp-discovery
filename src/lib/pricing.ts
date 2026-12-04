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
  return hasPublishedSession || (level === 3 && position === 2 && modality === "online");
}
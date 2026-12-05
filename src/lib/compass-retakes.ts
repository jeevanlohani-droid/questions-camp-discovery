export const RETAKE_PRICE_CENTS = 1500;
export const RETAKE_PRICE_ID = "curiosity_compass_retake_once";
export function validRetakePrice(price: { type: string; unit_amount: number | null; currency: string }, environment: string) {
  return environment === "sandbox" && price.type === "one_time" && price.unit_amount === RETAKE_PRICE_CENTS && price.currency === "usd";
}
export type CompassAccess = { allowed: boolean; enrolled?: boolean; latest?: string | null; next_date?: string | null; reason: string };

/** Calendar months, clamped to the final day, matching PostgreSQL's UTC interval. */
export function nextRetakeDate(last: string): Date {
  const d = new Date(last);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 3);
  const end = new Date(d.getTime());
  end.setUTCMonth(end.getUTCMonth() + 1);
  end.setUTCDate(0);
  d.setUTCDate(Math.min(day, end.getUTCDate()));
  return d;
}
export function retakeWindow(last: string, now = new Date()) {
  const opens = nextRetakeDate(last);
  return { opens, allowed: now >= opens, soon: now < opens && now.getTime() >= opens.getTime() - 14 * 86400000 };
}
export const retakeDateLabel = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
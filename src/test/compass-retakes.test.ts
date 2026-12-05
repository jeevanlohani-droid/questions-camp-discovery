import { describe, expect, it } from "vitest";
import { nextRetakeDate, RETAKE_PRICE_CENTS, retakeWindow, validRetakePrice } from "@/lib/compass-retakes";

describe("Compass retake rules", () => {
  it("charges standalone retakes $15, not the initial $25", () => {
    expect(RETAKE_PRICE_CENTS).toBe(1500);
    expect(validRetakePrice({ type: "one_time", unit_amount: 1500, currency: "usd" }, "sandbox")).toBe(true);
    expect(validRetakePrice({ type: "one_time", unit_amount: 2500, currency: "usd" }, "sandbox")).toBe(false);
  });
  it("permits only one-time test-mode prices for paid retakes", () => {
    expect(validRetakePrice({ type: "recurring", unit_amount: 1500, currency: "usd" }, "sandbox")).toBe(false);
    expect(validRetakePrice({ type: "one_time", unit_amount: 1500, currency: "usd" }, "live")).toBe(false);
  });
  it("locks enrolled retakes until exactly three calendar months from the last result", () => {
    const last = "2026-12-05T19:30:00.000Z";
    expect(nextRetakeDate(last).toISOString()).toBe("2027-03-05T19:30:00.000Z");
    expect(retakeWindow(last, new Date("2027-03-05T19:29:59Z")).allowed).toBe(false);
    expect(retakeWindow(last, new Date("2027-03-05T19:30:00Z")).allowed).toBe(true);
  });
  it("clamps month-end dates rather than letting the retake drift into another month", () => {
    expect(nextRetakeDate("2026-01-31T12:00:00Z").toISOString()).toBe("2026-04-30T12:00:00.000Z");
  });
  it("starts the refresh-soon window 14 days before opening, then switches to now", () => {
    const last = "2026-12-05T19:30:00Z";
    expect(retakeWindow(last, new Date("2027-02-19T19:29:59Z")).soon).toBe(false);
    expect(retakeWindow(last, new Date("2027-02-19T19:30:00Z")).soon).toBe(true);
    expect(retakeWindow(last, new Date("2027-03-05T19:30:00Z"))).toMatchObject({ soon: false, allowed: true });
  });
});
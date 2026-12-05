import { describe, expect, it } from "vitest";
import { scoreCompass, bandFor, DIMENSIONS, type DimensionKey } from "@/lib/compass";
const all = (v: number) => Object.fromEntries(DIMENSIONS.map((d) => [d.key, [v, v, v, v]])) as Record<DimensionKey, number[]>;
describe("Curiosity Compass scoring", () => {
  it("has 7 dimensions with 4 questions each", () => expect(DIMENSIONS.map((d) => d.questions.length)).toEqual([4, 4, 4, 4, 4, 4, 4]));
  it("scores always as 100% and never as 0%", () => {
    expect(scoreCompass(all(5)).scores.exploration).toBe(100);
    expect(scoreCompass(all(1)).overall).toBe(0);
  });
  it("maps 'often' everywhere (75%) to the 69th percentile, Strong", () => {
    const r = scoreCompass(all(4));
    expect(r.overall).toBe(75);
    expect(r.percentile).toBe(69);
    expect(r.band).toBe("Strong");
  });
  it("uses the four rating bands", () => {
    expect([10, 30, 70, 90].map(bandFor)).toEqual(["Emerging", "Developing", "Strong", "Exceptional"]);
  });
  it("rejects answers outside 1–5", () => expect(() => scoreCompass({ ...all(3), tools: [0, 3, 3, 3] })).toThrow());
});

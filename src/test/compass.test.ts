import { describe, expect, it } from "vitest";
import { scoreCompass, bandFor, DIMENSIONS, type DimensionKey } from "@/lib/compass";
const all = (v: number) => Object.fromEntries(DIMENSIONS.map((d) => [d.key, d.questions.map(() => v)])) as Record<DimensionKey, number[]>;
describe("Curiosity Compass scoring", () => {
  it("has the 27-item bank across 7 dimensions", () => {
    expect(DIMENSIONS.map((d) => d.questions.length)).toEqual([3, 4, 4, 4, 4, 4, 4]);
  });
  it("scores each dimension as the mean of its items", () => {
    const r = scoreCompass({ ...all(3), exploration: [4, 4, 1] });
    expect(r.scores.exploration).toBe(3);
  });
  it("overall is the mean of all 27 items, not of dimensions", () => {
    const r = scoreCompass({ ...all(2), exploration: [4, 4, 4] });
    expect(r.overall).toBe(Math.round(((12 + 48) / 27) * 100) / 100);
  });
  it("uses the official level bands", () => {
    expect([1, 1.99, 2, 2.74, 2.75, 3.49, 3.5, 4].map(bandFor)).toEqual(["Emerging", "Emerging", "Developing", "Developing", "Strong", "Strong", "Flourishing", "Flourishing"]);
  });
  it("rejects answers outside 1–4", () => expect(() => scoreCompass({ ...all(3), tools: [5, 3, 3, 3] })).toThrow());
});

import { describe, expect, it } from "vitest";
import { scoreCompass, bandFor, DIMENSIONS, ITEMS, PRESENTATION_ORDER, type DimensionKey } from "@/lib/compass";
const all = (v: number) => Object.fromEntries(DIMENSIONS.map((d) => [d.key, [v, v, v, v]])) as Record<DimensionKey, number[]>;
describe("Curiosity Compass v9.0 scoring", () => {
  it("has 28 items, 4 per dimension", () => expect(DIMENSIONS.map((d) => d.questions.length)).toEqual([4, 4, 4, 4, 4, 4, 4]));
  it("presents every item once in the v9.0 mixed order", () => {
    expect([...PRESENTATION_ORDER].sort((a, b) => a - b)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    expect(ITEMS[0]!.q).toBe("I explored a topic, object, or idea simply because it interested me.");
    expect(ITEMS[7]!).toMatchObject({ num: 1, i: 0 });
    expect(ITEMS[7]!.dim.key).toBe("exploration");
    expect(ITEMS[1]!.dim.key).toBe("challenge");
  });
  it("scores each dimension as the mean of its 4 items", () => {
    expect(scoreCompass({ ...all(3), exploration: [4, 4, 1, 1] }).scores.exploration).toBe(2.5);
  });
  it("overall is the mean of all 28 items", () => {
    expect(scoreCompass({ ...all(2), exploration: [4, 4, 4, 4] }).overall).toBe(Math.round(((16 + 48) / 28) * 100) / 100);
  });
  it("uses the v9.0 bands", () => {
    expect([1, 1.9, 2, 2.9, 3, 3.5, 3.6, 4].map(bandFor)).toEqual(["Emerging", "Emerging", "Developing", "Developing", "Strong", "Strong", "Very Strong", "Very Strong"]);
  });
  it("rejects answers outside 1–4", () => expect(() => scoreCompass({ ...all(3), tools: [5, 3, 3, 3] })).toThrow());
});
import { itemsFor, PARENT_QUESTIONS } from "@/lib/compass";
describe("Curiosity Compass parent version", () => {
  it("has 4 parent items per dimension in the same mixed order", () => {
    expect(Object.values(PARENT_QUESTIONS).map((q) => q.length)).toEqual([4, 4, 4, 4, 4, 4, 4]);
    const p = itemsFor("parent"), s = itemsFor("student");
    expect(p.map((x) => [x.num, x.dim.key, x.i])).toEqual(s.map((x) => [x.num, x.dim.key, x.i]));
    expect(p[0]!.q).toBe("My child explored a topic, object, or idea simply because it interested them.");
  });
});

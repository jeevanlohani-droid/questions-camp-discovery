import { describe, expect, it } from "vitest";
import { compassRecommendations } from "@/lib/compass-recommendations";

const levels = [1, 2, 3, 4, 5].map((n) => ({ number: n, name: `Level ${n}`, color: "" }));
const courses = levels.flatMap((l) => [1, 2, 3].map((p) => ({ id: `${l.number}-${p}`, slug: `${l.number}-${p}`, title: `Course ${l.number}-${p}`, summary: "", level_number: l.number, level_color: "", position: p })));

describe("standalone Compass course recommendations", () => {
  it("shows two real distinct courses with the growth match first", () => {
    const result = compassRecommendations(levels, courses, new Set(), "1-2");
    expect(result.map((r) => r.course.id)).toEqual(["1-2", "1-1"]);
    expect(result.map((r) => r.kind)).toEqual(["growth", "next"]);
  });
  it("keeps a matched L2 course locked and offers L1 until L1 is complete", () => {
    const result = compassRecommendations(levels, courses, new Set(["1-1"]), "2-1");
    expect(result[0]).toMatchObject({ course: { id: "2-1" }, locked: true, prerequisiteLevel: 1 });
    expect(result[1]).toMatchObject({ course: { id: "1-2" }, locked: false });
  });
  it("unlocks the L2 match only after all three L1 courses are complete", () => {
    const result = compassRecommendations(levels, courses, new Set(["1-1", "1-2", "1-3"]), "2-1");
    expect(result[0]).toMatchObject({ course: { id: "2-1" }, locked: false, prerequisiteLevel: null });
    expect(result[1]?.course.id).toBe("2-2");
  });
  it("does not offer an L3 growth match before L2 completion", () => {
    const result = compassRecommendations(levels, courses, new Set(["1-1", "1-2", "1-3"]), "3-3");
    expect(result[0]).toMatchObject({ locked: true, prerequisiteLevel: 2 });
    expect(result[1]?.course.level_number).toBe(2);
  });
  it("prefers a published unfinished L1 option over an unscheduled L1 course, without jumping to L2", () => {
    const result = compassRecommendations(levels, courses, new Set(["1-1"]), "2-1", new Set(["1-3", "2-1"]));
    expect(result[1]).toMatchObject({ course: { id: "1-3" }, locked: false });
  });
});
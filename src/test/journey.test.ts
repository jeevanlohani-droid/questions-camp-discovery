import { describe, expect, it } from "vitest";
import { computeJourney, journeySummary } from "@/lib/program";

const levels = [1, 2, 3, 4, 5].map((n) => ({ number: n, name: `L${n}`, color: "#000" }));
const courses = levels.flatMap((l) => [1, 2, 3].map((p) => ({ id: `${l.number}-${p}`, slug: `${l.number}-${p}`, title: "", summary: "", level_number: l.number, level_color: "#000", position: p })));

describe("curiosity journey", () => {
  it("L1 complete and one L2 course done: L1 completed, L2 in progress, rest locked", () => {
    const j = computeJourney(levels, courses, new Set(["1-1", "1-2", "1-3", "2-1"]));
    expect(j.progress.map((p) => p.status)).toEqual(["completed", "in_progress", "locked", "locked", "locked"]);
    expect(journeySummary(j.totalDone, j.current)).toBe("4 of 15 courses · Level 2 in progress");
  });
  it("a level stays locked until the previous one is complete, even with its courses done", () => {
    const j = computeJourney(levels, courses, new Set(["1-1", "2-1", "2-2", "2-3"]));
    expect(j.progress[0]!.status).toBe("in_progress");
    expect(j.progress[1]!.status).toBe("locked");
  });
  it("new student starts with Level 1 in progress", () => {
    const j = computeJourney(levels, courses, new Set());
    expect(journeySummary(j.totalDone, j.current)).toBe("0 of 15 courses · Level 1 in progress");
  });
});

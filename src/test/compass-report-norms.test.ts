import { describe, expect, it } from "vitest";
import { empiricalPercentile, classProfile } from "@/lib/compass-reports";
import type { CompassResult } from "@/lib/compass";
describe("real respondent percentiles", () => {
  it("keeps percentiles null until three distinct respondents", () => {
    expect(empiricalPercentile(3, [{ id: "a", date: "2026-01-01", score: 2 }, { id: "b", date: "2026-01-01", score: 3 }])).toBeNull();
  });
  it("uses actual scores and midrank ties once three respondents exist", () => {
    expect(empiricalPercentile(3, [2, 3, 4].map((score, i) => ({ id: String(i), date: "2026-01-01", score })))).toBe(50);
    expect(empiricalPercentile(4, [2, 3, 4].map((score, i) => ({ id: String(i), date: "2026-01-01", score })))).toBe(83);
  });
  it("does not turn three retakes by one respondent into a three-person norm", () => {
    expect(empiricalPercentile(3, [1, 2, 3].map((n) => ({ id: "one", date: `2026-0${n}-01`, score: n })))).toBeNull();
  });
  it("uses the latest response per person", () => {
    expect(empiricalPercentile(3, [{ id: "a", date: "2026-01-01", score: 1 }, { id: "a", date: "2026-02-01", score: 4 }, { id: "b", date: "2026-01-01", score: 2 }, { id: "c", date: "2026-01-01", score: 3 }])).toBe(50);
  });
});
describe("enrolled teacher class summaries", () => {
  const row = (id: string, student: string, respondent: string, value: number, date = "2026-01-01"): CompassResult => ({ id, student_record_id: student, respondent, overall_score: value, created_at: date, scores: { exploration: value, persistence: value, challenge: value, questions: value, perspective: value, experiential: value, tools: value }, answers: {}, band: "Strong", entitlement: "enrolled", info: {}, is_paid_retake: false, overall: value, payment_id: null, percentile: null, taken_by: null });
  it("excludes standalone children and keeps parent/self versions separate", () => {
    const p = classProfile([row("a", "enrolled", "student", 3), row("b", "standalone", "student", 1), row("c", "enrolled", "parent", 4)], ["enrolled"], "student");
    expect(p.count).toBe(1);
    expect(p.average).toBe(3);
    expect(p.rows.map((r) => r.id)).toEqual(["a"]);
  });
  it("counts students rather than retakes", () => {
    const p = classProfile([row("a", "enrolled", "student", 2), row("b", "enrolled", "student", 4, "2026-02-01")], ["enrolled"], "student");
    expect(p.count).toBe(1); expect(p.average).toBe(4);
  });
});
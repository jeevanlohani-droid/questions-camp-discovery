import { describe, it, expect } from "vitest";
import {
  eligibleQualification,
  quizScore,
  stageAvailable,
  trainingStages,
} from "@/lib/teacher-training";
describe("prototype teacher training rules", () => {
  it("requires a bachelors qualification or higher", () => {
    expect(eligibleQualification("Bachelor's degree")).toBe(true);
    expect(eligibleQualification("Below bachelor's")).toBe(false);
    expect(eligibleQualification("")).toBe(false);
  });
  it("uses 75 percent as the quiz pass threshold", () => {
    expect(quizScore([0, 1, 2, 0], [0, 1, 2, 1])).toBe(75);
    expect(quizScore([0, 1, 0, 0], [0, 1, 2, 1])).toBe(50);
  });
  it("requires all questions to be answered", () => {
    expect(quizScore([0], [0, 1])).toBeNull();
    expect(quizScore([-1, 1], [0, 1])).toBeNull();
  });
  it("unlocks the three courses in order", () => {
    expect(trainingStages).toHaveLength(3);
    expect(trainingStages.flatMap((s) => s.modules)).toHaveLength(13);
    expect(stageAvailable(1, [])).toBe(false);
    const first = trainingStages[0];
    if (!first) throw new Error("Missing stage");
    expect(
      stageAvailable(
        1,
        first.modules.map((m) => m.id),
      ),
    ).toBe(true);
    expect(
      stageAvailable(
        2,
        first.modules.map((m) => m.id),
      ),
    ).toBe(false);
  });
});

import { describe, it, expect } from "vitest";
import curiosity from "@/content/courses/course_content_curiosity_launch.json";
import evidence from "@/content/courses/course_content_evidence_expedition.json";
import reasoning from "@/content/courses/course_content_reasoning_rally.json";
import { courseContentSchema, CONTENT_COURSE_LEVELS } from "@/lib/course-content";

describe("Supplied full twelve-week course content", () => {
  for (const [source, slug, level, count] of [[curiosity, "curiosity-launch", 1, 56], [evidence, "evidence-expedition", 2, 60], [reasoning, "reasoning-rally", 3, 60]] as const) {
    it(`${slug} has twelve complete, unique weeks and every supplied activity`, () => {
      const course = courseContentSchema.parse(source);
      expect(course.slug).toBe(slug);
      expect(course.week_count).toBe(12);
      expect(course.weeks.map((week) => week.week_no)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
      expect(course.weeks.flatMap((week) => week.activities)).toHaveLength(count);
      expect(course).toEqual(source);
    });
    it(`${slug} stays on level ${level} of the Journey`, () => {
      expect(CONTENT_COURSE_LEVELS[slug]).toBe(level);
    });
  }
  it("rejects missing or duplicated weeks", () => {
    expect(courseContentSchema.safeParse({ ...curiosity, weeks: curiosity.weeks.slice(1) }).success).toBe(false);
    expect(courseContentSchema.safeParse({ ...curiosity, weeks: curiosity.weeks.map(() => curiosity.weeks[0]) }).success).toBe(false);
  });
});
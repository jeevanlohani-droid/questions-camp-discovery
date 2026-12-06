import { z } from "zod";

const activitySchema = z.object({
  title: z.string(), purpose: z.string(), teach: z.array(z.string()),
  launch: z.string(), say: z.array(z.string()), steps: z.array(z.string()),
  lookfors: z.string(), debrief: z.string(), stretch: z.string(),
  pitfall: z.string(), links: z.array(z.array(z.string())),
});
export const courseWeekSchema = z.object({
  week_no: z.number().int().min(1).max(12), title: z.string(), type: z.string(),
  lead_competency: z.string(), level_band: z.string(), driving_question: z.string(),
  about: z.string(), seeds: z.string(), build_bit: z.string().nullable(), artifact: z.string(),
  outcomes: z.array(z.string()), setup: z.array(z.string()), prework: z.array(z.string()),
  materials: z.array(z.object({ name: z.string(), desc: z.string(), role: z.string().optional(), path: z.string().optional() })),
  flow: z.array(z.object({ time: z.string(), title: z.string(), mode: z.string(), note: z.string() })),
  sixty_min_variant: z.string(), activities: z.array(activitySchema),
});
export const courseContentSchema = z.object({
  slug: z.string(), title: z.string(), level_band: z.string(), lead_competencies: z.array(z.string()),
  artifact_name: z.string(), artifact_summary: z.string(), week_count: z.literal(12),
  weeks: z.array(courseWeekSchema).length(12),
}).superRefine((course, context) => {
  if (new Set(course.weeks.map((week) => week.week_no)).size !== 12)
    context.addIssue({ code: "custom", message: "Every week from 1 through 12 must occur once." });
});
export type CourseWeekContent = z.infer<typeof courseWeekSchema>;
export function readCourseWeek(value: unknown): CourseWeekContent | null {
  if (value == null) return null;
  return courseWeekSchema.parse(value);
}
export const CONTENT_COURSE_LEVELS: Record<string, number> = {
  "curiosity-launch": 1, "evidence-expedition": 2, "reasoning-rally": 3,
};
// Keep source JSON untouched; display current platform terminology and Compass rules.
export function displayCourseText(text: string) {
  return text.replace(/\bMoodle\b/gi, "Learning Portal").replace(/15-item/g, "28-item").replace(/&amp;/g, "&");
}
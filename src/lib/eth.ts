// Client-safe ETH / Moodle delivery helpers (shared with tests).
import { z } from "zod";

export const DELIVERY_ROLES = ["teacher_guide", "course_plan", "student_guide", "live_class", "test"] as const;
export type DeliveryRole = (typeof DELIVERY_ROLES)[number];
export const TEACHER_ONLY_ROLES: readonly DeliveryRole[] = ["teacher_guide", "course_plan"];
export const ROLE_LABELS: Record<DeliveryRole, string> = {
  teacher_guide: "Teacher guide",
  course_plan: "Course plan",
  student_guide: "Student guide",
  live_class: "Live class",
  test: "Moodle quiz",
};

/** Canonical string signed for a Moodle SSO launch. */
export function ssoPayload(p: { email: string; ref: string; studentId: string; ts: number }): string {
  return `${p.email.toLowerCase()}|${p.ref}|${p.studentId}|${p.ts}`;
}

export const moodleResultSchema = z.object({
  qc_student_id: z.string().uuid(),
  lesson_id: z.string().uuid(),
  external_ref: z.string().min(1).max(500),
  attempt_id: z.string().min(1).max(200),
  grade: z.number().finite().nullable().optional(),
  max_grade: z.number().finite().positive().nullable().optional(),
  response: z.record(z.string(), z.unknown()).optional(),
  completed_at: z.string().datetime().nullable().optional(),
});
export type MoodleResult = z.infer<typeof moodleResultSchema>;

/** Results older/newer than this many seconds are rejected (replay guard). */
export const MAX_CLOCK_SKEW_SECONDS = 300;
export function timestampFresh(ts: number, nowSeconds: number): boolean {
  return Number.isFinite(ts) && Math.abs(nowSeconds - ts) <= MAX_CLOCK_SKEW_SECONDS;
}

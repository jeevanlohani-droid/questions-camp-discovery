// Week links: plain secure web links (teacher guide, plan, student guide, Zoom live class).
export const DELIVERY_ROLES = ["teacher_guide", "course_plan", "student_guide", "live_class"] as const;
export type DeliveryRole = (typeof DELIVERY_ROLES)[number];
export const ROLE_LABELS: Record<DeliveryRole, string> = {
  teacher_guide: "Teacher guide (teachers only)",
  course_plan: "Course plan (teachers only)",
  student_guide: "Student guide",
  live_class: "Zoom live class",
};
export function isSecureLink(url: string): boolean {
  try { return new URL(url).protocol === "https:"; } catch { return false; }
}

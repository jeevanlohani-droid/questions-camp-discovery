import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const RUBRIC_VALUES = ["Not yet", "Developing", "Met"] as const;
export const SUPPORT_MODES = ["Supported", "Core", "Expert"] as const;
export const ATTENDANCE_VALUES = ["present", "late", "absent"] as const;
export function assertClassroomSaved(result: {
  data: unknown;
  error: { message: string } | null;
}) {
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new Error("Nothing was saved. Refresh the class and try again.");
}
export function attendanceSummary(rows: { status: string }[]) {
  const attended = rows.filter((r) => r.status === "present" || r.status === "late").length;
  return {
    attended,
    total: rows.length,
    percent: rows.length ? Math.round((attended / rows.length) * 100) : null,
  };
}
export function isCurrentReview(
  review: { worksheet_updated_at: string },
  worksheet: { updated_at: string; submitted: boolean },
) {
  return (
    worksheet.submitted &&
    Date.parse(review.worksheet_updated_at) === Date.parse(worksheet.updated_at)
  );
}
export function reviewedEvidence(
  review: Pick<Tables<"worksheet_reviews">, "claim_proof" | "checkable_claim" | "evidence">,
) {
  return [review.claim_proof, review.checkable_claim, review.evidence].filter((v) => v === "Met")
    .length;
}
export const classroomQuery = (userId: string) =>
  queryOptions({
    queryKey: ["classroom", userId],
    queryFn: async () => {
      const [sessions, attendance, reviews, support, meetings] = await Promise.all([
        supabase
          .from("class_sessions")
          .select("*")
          .order("session_date", { ascending: false })
          .limit(500),
        supabase.from("session_attendance").select("*").order("id").limit(1500),
        supabase
          .from("worksheet_reviews")
          .select("*")
          .order("reviewed_at", { ascending: false })
          .limit(500),
        supabase.from("learning_support").select("*").order("id").limit(500),
        supabase.from("class_meetings").select("*").order("listing_id").limit(200),
      ]);
      for (const q of [sessions, attendance, reviews, support, meetings])
        if (q.error) throw q.error;
      return {
        sessions: sessions.data ?? [],
        attendance: attendance.data ?? [],
        reviews: reviews.data ?? [],
        support: support.data ?? [],
        meetings: meetings.data ?? [],
      };
    },
  });
export type Classroom = Awaited<
  ReturnType<NonNullable<ReturnType<typeof classroomQuery>["queryFn"]>>
>;
export const submittedWorksheetsQuery = (userId: string, lessonIds: string[]) =>
  queryOptions({
    queryKey: ["submitted-worksheets", userId, lessonIds],
    queryFn: async () => {
      if (!lessonIds.length) return [];
      const r = await supabase
        .from("student_worksheets")
        .select("*")
        .in("lesson_id", lessonIds)
        .eq("submitted", true)
        .order("updated_at", { ascending: false })
        .limit(500);
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });
export async function openLearningFile(path: string) {
  const r = await supabase.storage.from("learning-files").createSignedUrl(path, 60);
  if (r.error) throw r.error;
  window.open(r.data.signedUrl, "_blank", "noopener,noreferrer");
}

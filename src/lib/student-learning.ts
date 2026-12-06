import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { studentsQuery, studentJourneyQuery } from "./role-data";
import { ladderQuery } from "./program";
import { compassStudentQuery } from "./compass";

export const studentLearningQuery = (userId: string) =>
  queryOptions({
    queryKey: ["student-learning", userId],
    queryFn: ({ client }) => fetchStudentLearning(userId, client),
  });
async function fetchStudentLearning(userId: string, client: QueryClient) {
  const students = await client.fetchQuery(studentsQuery(userId));
  const student = students[0] ?? null;
  const ladder = await client.ensureQueryData(ladderQuery);
  const studentId = student?.id ?? "00000000-0000-0000-0000-000000000000";
  const [journey, enrollments, lessons, worksheets, journals, compass] = await Promise.all([
    client.fetchQuery(studentJourneyQuery(studentId)),
    supabase
      .from("enrollments")
      .select(
        "id,created_at,listing:listings(id,title,course_id,format,location,schedule,provider:profiles(display_name))",
      )
      .eq("student_record_id", studentId)
      .order("created_at")
      .limit(100),
    supabase.from("learning_lessons").select("*").order("week_number").limit(180),
    supabase
      .from("student_worksheets")
      .select("*")
      .eq("student_record_id", studentId)
      .order("updated_at", { ascending: false })
      .limit(180),
    supabase
      .from("student_journals")
      .select("*")
      .eq("student_record_id", studentId)
      .order("journal_date", { ascending: false })
      .limit(100),
    student ? client.fetchQuery(compassStudentQuery(studentId)) : Promise.resolve(null),
  ]);
  for (const q of [enrollments, lessons, worksheets, journals]) if (q.error) throw q.error;
  return {
    student,
    ladder,
    completed: journey.completed,
    enrollments: enrollments.data ?? [],
    lessons: lessons.data ?? [],
    worksheets: worksheets.data ?? [],
    journals: journals.data ?? [],
    compass,
  };
}
export type StudentLearning = Awaited<ReturnType<typeof fetchStudentLearning>>;

export function chooseWeeklyCourse(data: StudentLearning, enrollmentId?: string) {
  const enrollment =
    data.enrollments.find((e) => e.id === enrollmentId) ??
    data.enrollments.find(
      (e) =>
        !data.completed.includes(e.listing?.course_id ?? "") &&
        data.lessons.some((l) => l.course_id === e.listing?.course_id),
    ) ??
    data.enrollments[0];
  const course = data.ladder.courses.find((c) => c.id === enrollment?.listing?.course_id);
  const lesson = data.lessons.find((l) => l.course_id === course?.id && l.week_number === 1);
  return { enrollment, course, lesson };
}

export function validWorksheetClaim(claim: string) {
  return claim.trim().length > 0 && claim.length <= 2000;
}

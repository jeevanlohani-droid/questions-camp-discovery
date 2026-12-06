import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MeetingLink } from "@/components/classroom-workflows";
import { supabase } from "@/integrations/supabase/client";
import { studentsQuery } from "@/lib/role-data";
import { classroomQuery, attendanceSummary } from "@/lib/classroom";
import { LearningEvidence } from "@/components/learning-safeguards";

export const parentLearningQuery = (userId: string) =>
  queryOptions({
    queryKey: ["parent-weekly", userId],
    queryFn: async () => {
      const [enrollments, lessons] = await Promise.all([
        supabase
          .from("enrollments")
          .select(
            "*,listing:listings(id,title,course_id,format,location,schedule,branch:center_branches(name,address))",
          )
          .order("created_at", { ascending: false })
          .limit(300),
        supabase
          .from("learning_lessons")
          .select("id,course_id,week_number,title,big_question,worksheet_label")
          .order("week_number")
          .limit(180),
      ]);
      for (const q of [enrollments, lessons]) if (q.error) throw q.error;
      return { enrollments: enrollments.data ?? [], lessons: lessons.data ?? [] };
    },
  });
export function ParentWeeklyLearning({
  userId,
  atHome = false,
}: {
  userId: string;
  atHome?: boolean;
}) {
  const { data: children } = useSuspenseQuery(studentsQuery(userId, true));
  const { data } = useSuspenseQuery(parentLearningQuery(userId));
  const { data: classroom } = useSuspenseQuery(classroomQuery(userId));
  const [childId, setChildId] = useState("");
  const child = children.find((c) => c.id === childId) ?? children[0];
  if (!child) return null;
  const enrollments = data.enrollments.filter((e) => e.student_record_id === child.id);
  const attendance = classroom.attendance.filter((a) => a.student_record_id === child.id);
  const summary = attendanceSummary(attendance);
  const reviews = classroom.reviews.filter((r) => r.student_record_id === child.id);
  return (
    <section className="portal-workspace-section">
      {children.length > 1 && (
        <div className="mb-4 max-w-sm">
          <Label htmlFor="parent-week-child">Choose child</Label>
          <select
            id="parent-week-child"
            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            value={child.id}
            onChange={(e) => setChildId(e.target.value)}
          >
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <h2>{atHome ? `Do it together — ${child.name}` : `This week — ${child.name}`}</h2>
      {!atHome && (
        <div className="portal-kpis mb-4">
          <div className="portal-kpi">
            <strong>{summary.percent === null ? "—" : `${summary.percent}%`}</strong>
            <span>
              Attendance · {summary.attended} of {summary.total} posted sessions
            </span>
          </div>
          <div className="portal-kpi">
            <strong>{reviews.length}</strong>
            <span>Teacher-validated worksheets</span>
          </div>
        </div>
      )}
      {enrollments.map((e) => {
        const sessions = classroom.sessions.filter((s) => s.listing_id === e.listing_id);
        const session = sessions[0];
        const lesson =
          data.lessons.find((l) => l.id === session?.lesson_id) ??
          data.lessons.find((l) => l.course_id === e.listing?.course_id);
        const address = e.listing?.branch?.address || e.listing?.location;
        const lessonIds = new Set(
          data.lessons.filter((l) => l.course_id === e.listing?.course_id).map((l) => l.id),
        );
        const validated = reviews.filter((r) => lessonIds.has(r.lesson_id));
        return (
          <article key={e.id} className="mb-5 border-b border-border pb-5">
            <h3 className="text-base font-bold">
              {e.listing?.title}
              {lesson ? ` · Week ${lesson.week_number}` : ""}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {e.listing?.schedule || "Schedule to be confirmed"}
            </p>
            {atHome ? (
              <>
                {lesson ? (
                  <div className="portal-scaffold mt-3">
                    <b>Explore the week's big question together</b>
                    <p className="my-2">{lesson.big_question}</p>
                    <p>
                      Encourage questions. Discuss ideas at home. Support exploring new interests.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-muted-foreground">
                    Weekly activities will appear when course materials are added.
                  </p>
                )}
              </>
            ) : (
              <>
                {session?.summary && <p className="mt-3 whitespace-pre-line">{session.summary}</p>}
                {attendance
                  .filter((a) => sessions.some((s) => s.id === a.session_id))
                  .map((a) => (
                    <p key={a.id} className="mt-2 text-sm">
                      {classroom.sessions.find((s) => s.id === a.session_id)?.session_date}:{" "}
                      <span className="capitalize font-bold">{a.status}</span>
                      {a.status === "absent" &&
                        ` · ${a.catch_up_done ? "Catch-up complete" : "Catch-up needed"}`}
                    </p>
                  ))}
                {validated.map((r) => (
                  <div className="mt-4" key={r.worksheet_id}>
                    <p className="text-sm font-bold">
                      {data.lessons.find((l) => l.id === r.lesson_id)?.worksheet_label} · Teacher
                      validated
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        ["Claim vs proof", r.claim_proof],
                        ["Checkable claim", r.checkable_claim],
                        ["Evidence", r.evidence],
                      ].map(([label, value]) => (
                        <span key={label} className="portal-pill">
                          {label}: {value}
                        </span>
                      ))}
                    </div>
                    {r.feedback && <p className="mt-2 whitespace-pre-line text-sm">{r.feedback}</p>}
                    {r.teacher_reply && (
                      <>
                        <p className="mt-2 text-sm font-bold">Teacher's answer</p>
                        <p className="whitespace-pre-line text-sm">{r.teacher_reply}</p>
                      </>
                    )}
                  </div>
                ))}
                {!validated.length && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Teacher-validated learning will appear after work is reviewed.
                  </p>
                )}
                {e.listing?.format === "online" ? (
                  <MeetingLink userId={userId} listingId={e.listing_id} />
                ) : (
                  address && (
                    <Button asChild size="sm" variant="outline" className="mt-3">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MapPin className="size-4" />
                        Directions to class
                      </a>
                    </Button>
                  )
                )}
              </>
            )}
          </article>
        );
      })}
      {!enrollments.length && (
        <p className="text-muted-foreground">No active classes for {child.name} yet.</p>
      )}
      {!atHome && <LearningEvidence studentId={child.id} title={`${child.name}'s saved learning evidence`} />}
    </section>
  );
}

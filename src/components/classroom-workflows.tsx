import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Video, ExternalLink, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  ATTENDANCE_VALUES,
  RUBRIC_VALUES,
  SUPPORT_MODES,
  classroomQuery,
  submittedWorksheetsQuery,
  isCurrentReview,
  openLearningFile,
  assertClassroomSaved,
} from "@/lib/classroom";

const selectClass = "h-9 w-full rounded-md border border-input bg-card px-2 text-sm";
function useClassroomSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action: () => PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
      const r = await action();
      assertClassroomSaved(r);
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["classroom"] }),
        qc.invalidateQueries({ queryKey: ["submitted-worksheets"] }),
        qc.invalidateQueries({ queryKey: ["learning-notifications"] }),
      ]);
      toast.success("Saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
export function MeetingLink({
  userId,
  listingId,
  editable = false,
}: {
  userId: string;
  listingId: string;
  editable?: boolean;
}) {
  const { data } = useSuspenseQuery(classroomQuery(userId));
  const current = data.meetings.find((m) => m.listing_id === listingId);
  const save = useClassroomSave();
  return (
    <div className="my-4 space-y-3">
      {current?.join_url && (
        <Button asChild size="sm">
          <a href={current.join_url} target="_blank" rel="noopener noreferrer">
            <Video className="size-4" />
            Join virtual class
          </a>
        </Button>
      )}
      {editable && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const url = String(new FormData(e.currentTarget).get("join_url") ?? "").trim();
            if (url && !url.startsWith("https://")) {
              toast.error("Use a secure https meeting link.");
              return;
            }
            save.mutate(() =>
              supabase
                .from("class_meetings")
                .upsert({
                  listing_id: listingId,
                  join_url: url,
                  updated_at: new Date().toISOString(),
                }).select("listing_id").single(),
            );
          }}
        >
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="join_url">Private virtual-class link</Label>
            <Input
              id="join_url"
              name="join_url"
              type="url"
              defaultValue={current?.join_url ?? ""}
            />
          </div>
          <Button size="sm" variant="outline" disabled={save.isPending}>
            Save meeting link
          </Button>
        </form>
      )}
    </div>
  );
}
export function ClassroomWorkflows({
  userId,
  listingId,
  lessons,
  students,
}: {
  userId: string;
  listingId: string;
  lessons: Tables<"learning_lessons">[];
  students: Tables<"student_records">[];
}) {
  const { data } = useSuspenseQuery(classroomQuery(userId));
  const { data: worksheets } = useSuspenseQuery(
    submittedWorksheetsQuery(
      userId,
      lessons.map((l) => l.id),
    ),
  );
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const save = useClassroomSave();
  const session = data.sessions.find((s) => s.listing_id === listingId && s.session_date === date);
  const posted = data.attendance.filter((a) => a.session_id === session?.id);
  const reviewQueue = worksheets.filter((w) => students.some((s) => s.id === w.student_record_id));
  const missingReviews = session?.lesson_id
    ? reviewQueue.filter(
        (w) =>
          w.lesson_id === session.lesson_id &&
          !data.reviews.some((r) => r.worksheet_id === w.id && isCurrentReview(r, w)),
      ).length
    : 0;
  const catches = data.attendance.filter(
    (a) =>
      a.status === "absent" &&
      !a.catch_up_done &&
      data.sessions.some(
        (s) => s.id === a.session_id && s.listing_id === listingId && s.completed_at,
      ),
  );
  return (
    <>
      <section className="portal-workspace-section">
        <h2>Attendance — this session</h2>
        <div className="mb-4 max-w-xs">
          <Label htmlFor="session-date">Session date</Label>
          <Input
            id="session-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        {!session ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              save.mutate(() =>
                supabase
                  .from("class_sessions")
                  .insert({
                    listing_id: listingId,
                    teacher_id: userId,
                    session_date: date,
                    lesson_id: String(fd.get("lesson")) || null,
                    minutes: Number(fd.get("minutes")),
                  }).select("id").single(),
              );
            }}
          >
            <div className="min-w-48 flex-1">
              <Label htmlFor="session-lesson">Weekly lesson</Label>
              <select id="session-lesson" name="lesson" className={selectClass}>
                <option value="">Class session (no loaded lesson)</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    Week {l.week_number} · {l.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-28">
              <Label htmlFor="minutes">Minutes</Label>
              <Input
                id="minutes"
                name="minutes"
                type="number"
                min={1}
                max={600}
                defaultValue={60}
                required
              />
            </div>
            <Button disabled={save.isPending || !date}>Open session</Button>
          </form>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              {session.minutes} minutes ·{" "}
              {session.completed_at ? "Completed · attendance posted" : "Session open"}
            </p>
            <div className="portal-list bg-card">
              {students.map((student) => {
                const mark = posted.find((a) => a.student_record_id === student.id);
                return (
                  <div className="portal-list-row" key={student.id}>
                    <span className="portal-avatar size-8 text-xs">{student.name.charAt(0)}</span>
                    <b className="min-w-0 flex-1">{student.name}</b>
                    <select
                      aria-label={`Attendance for ${student.name}`}
                      className={`${selectClass} max-w-36`}
                      value={mark?.status ?? ""}
                      disabled={!!session.completed_at || save.isPending}
                      onChange={(e) => {
                        const status = e.currentTarget.value;
                        save.mutate(() =>
                          supabase
                            .from("session_attendance")
                            .upsert(
                              {
                                session_id: session.id,
                                student_record_id: student.id,
                                status,
                              },
                              { onConflict: "session_id,student_record_id" },
                            ).select("id").single(),
                        );
                      }}
                    >
                      <option value="" disabled>
                        Not marked
                      </option>
                      {ATTENDANCE_VALUES.map((v) => (
                        <option key={v} value={v}>
                          {v.charAt(0).toUpperCase() + v.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
              {!students.length && (
                <p className="p-4 text-muted-foreground">No enrolled students.</p>
              )}
            </div>
            {!session.completed_at && (
              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const summary = String(new FormData(e.currentTarget).get("summary") ?? "");
                  save.mutate(() =>
                    supabase
                      .from("class_sessions")
                      .update({ summary, completed_at: new Date().toISOString() })
                      .eq("id", session.id).select("id").single(),
                  );
                }}
              >
                <h3 className="font-bold">Close out the session</h3>
                <Label htmlFor="session-summary">Session recap</Label>
                <Textarea
                  id="session-summary"
                  name="summary"
                  maxLength={2000}
                  defaultValue={session.summary}
                />
                <p className="text-sm text-muted-foreground">
                  Attendance marked: {posted.length}/{students.length} ·{" "}
                  {missingReviews
                    ? `${missingReviews} worksheet reviews outstanding`
                    : "Engagement reviewed"}
                </p>
                <Button
                  disabled={
                    save.isPending ||
                    !students.length ||
                    posted.length !== students.length ||
                    missingReviews > 0
                  }
                >
                  <ClipboardCheck className="size-4" />
                  Mark class complete
                </Button>
                <p className="text-xs text-muted-foreground">
                  Posts attendance, records teaching hours and flags absentees for catch-up. Course
                  completion stays separate.
                </p>
              </form>
            )}
            {session.completed_at && session.summary && (
              <p className="mt-3 whitespace-pre-line">{session.summary}</p>
            )}
          </>
        )}
      </section>
      <section className="portal-workspace-section">
        <h2>Follow-ups · student work & questions</h2>
        {reviewQueue.map((w) => (
          <WorksheetReview
            key={`${w.id}:${w.updated_at}`}
            userId={userId}
            worksheet={w}
            student={students.find((s) => s.id === w.student_record_id)?.name ?? "Student"}
            lesson={lessons.find((l) => l.id === w.lesson_id)?.worksheet_label ?? "Worksheet"}
            review={data.reviews.find((r) => r.worksheet_id === w.id)}
          />
        ))}
        {!reviewQueue.length && (
          <p className="text-muted-foreground">No submitted worksheets yet.</p>
        )}
      </section>
      <section className="portal-workspace-section">
        <h2>Learning support</h2>
        <div className="portal-list bg-card">
          {students.map((s) => (
            <div className="portal-list-row" key={s.id}>
              <b className="min-w-0 flex-1">{s.name}</b>
              <select
                aria-label={`Learning support for ${s.name}`}
                className={`${selectClass} max-w-36`}
                value={
                  data.support.find(
                    (m) => m.listing_id === listingId && m.student_record_id === s.id,
                  )?.mode ?? "Core"
                }
                disabled={save.isPending}
                onChange={(e) => {
                  const mode = e.currentTarget.value;
                  save.mutate(() =>
                    supabase
                      .from("learning_support")
                      .upsert(
                        {
                          listing_id: listingId,
                          student_record_id: s.id,
                          mode,
                          updated_by: userId,
                        },
                        { onConflict: "listing_id,student_record_id" },
                      ).select("id").single(),
                  );
                }}
              >
                {SUPPORT_MODES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>
      <section className="portal-workspace-section">
        <h2>Catch-up</h2>
        {catches.map((a) => (
          <form
            key={a.id}
            className="mb-4 border-b border-border pb-4"
            onSubmit={(e) => {
              e.preventDefault();
              const note = String(new FormData(e.currentTarget).get("note") ?? "");
              save.mutate(() =>
                supabase
                  .from("session_attendance")
                  .update({
                    catch_up_done: true,
                    catch_up_note: note,
                  })
                  .eq("id", a.id).select("id").single(),
              );
            }}
          >
            <p className="mb-2 font-bold">
              {students.find((s) => s.id === a.student_record_id)?.name} ·{" "}
              {data.sessions.find((s) => s.id === a.session_id)?.session_date}
            </p>
            <Label htmlFor={`catch-${a.id}`}>Catch-up note</Label>
            <Textarea id={`catch-${a.id}`} name="note" maxLength={2000} required className="my-2" />
            <Button size="sm" variant="outline" disabled={save.isPending}>
              <Check className="size-4" />
              Mark catch-up complete
            </Button>
          </form>
        ))}
        {!catches.length && <p className="text-muted-foreground">No outstanding catch-ups.</p>}
      </section>
    </>
  );
}
function WorksheetReview({
  userId,
  worksheet: w,
  student,
  lesson,
  review,
}: {
  userId: string;
  worksheet: Tables<"student_worksheets">;
  student: string;
  lesson: string;
  review: Tables<"worksheet_reviews"> | undefined;
}) {
  const save = useClassroomSave();
  const current = review && isCurrentReview(review, w);
  return (
    <details className="mb-3 border-b border-border pb-3">
      <summary className="cursor-pointer py-2 font-bold text-primary">
        {student} · {lesson}{" "}
        <span className="portal-pill ml-2">{current ? "Reviewed" : "Needs review"}</span>
        {w.teacher_question && " · Question for teacher"}
      </summary>
      <form
        className="mt-3 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          save.mutate(() =>
            supabase
              .from("worksheet_reviews")
              .upsert({
                worksheet_id: w.id,
                student_record_id: w.student_record_id,
                lesson_id: w.lesson_id,
                reviewed_by: userId,
                worksheet_updated_at: w.updated_at,
                reviewed_at: new Date().toISOString(),
                claim_proof: String(fd.get("claim_proof")),
                checkable_claim: String(fd.get("checkable_claim")),
                evidence: String(fd.get("evidence")),
                feedback: String(fd.get("feedback") ?? ""),
                teacher_reply: String(fd.get("teacher_reply") ?? ""),
              }).select("worksheet_id").single(),
          );
        }}
      >
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            ["Claim", w.claim_example],
            ["Proof", w.proof_example],
            ["Truth Test claim", w.truth_claim],
            ["Checkable proof", w.checkable_proof],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-line text-sm">{value || "—"}</dd>
            </div>
          ))}
        </dl>
        {w.photo_path && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              openLearningFile(w.photo_path ?? "").catch((e: Error) => toast.error(e.message))
            }
          >
            <ExternalLink className="size-4" />
            Open paper worksheet
          </Button>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ["claim_proof", "Claim vs proof"],
              ["checkable_claim", "Checkable claim"],
              ["evidence", "Evidence"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <Label htmlFor={`${w.id}-${key}`}>{label}</Label>
              <select
                id={`${w.id}-${key}`}
                name={key}
                className={selectClass}
                defaultValue={review?.[key] ?? ""}
                required
              >
                <option value="" disabled>
                  Select your assessment
                </option>
                {RUBRIC_VALUES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div>
          <Label htmlFor={`feedback-${w.id}`}>
            Teacher feedback · shared with student and parent
          </Label>
          <Textarea
            id={`feedback-${w.id}`}
            name="feedback"
            defaultValue={review?.feedback ?? ""}
            maxLength={2000}
          />
        </div>
        {w.teacher_question && (
          <div className="portal-scaffold">
            <b>Student question</b>
            <p className="my-2 whitespace-pre-line">{w.teacher_question}</p>
            <Label htmlFor={`reply-${w.id}`}>
              Answer question · shared with student and parent
            </Label>
            <Textarea
              id={`reply-${w.id}`}
              name="teacher_reply"
              defaultValue={review?.teacher_reply ?? ""}
              maxLength={2000}
            />
          </div>
        )}
        <Button size="sm" disabled={save.isPending}>
          <Check className="size-4" />
          {current ? "Update feedback" : "Validate & send feedback"}
        </Button>
      </form>
    </details>
  );
}

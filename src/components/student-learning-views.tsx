import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, Check, Compass, Download, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { MeetingLink } from "@/components/classroom-workflows";
import { isCurrentReview, openLearningFile, reviewedEvidence } from "@/lib/classroom";
import { CompassSummary } from "@/components/compass-summary";
import { CompassRetakeControl } from "@/components/compass-retake-control";
import { CuriosityRadar } from "@/components/compass-report-visuals";
import { supabase } from "@/integrations/supabase/client";
import { courseArtwork } from "@/lib/brand";
import { asRespondent, strengthsAndGrowth, fmtScore, bandFor } from "@/lib/compass";
import { davinciChat } from "@/lib/compass.functions";
import { LearningEvidence } from "@/components/learning-safeguards";
import { consentQuery, hasConsent } from "@/lib/learning-governance";
import { computeJourney, journeySummary } from "@/lib/program";
import {
  chooseWeeklyCourse,
  studentLearningQuery,
  validWorksheetClaim,
  type StudentLearning,
} from "@/lib/student-learning";

type View = "home" | "courses" | "week" | "worksheet" | "journal" | "profile";
export function StudentLearningView({
  userId,
  view,
  enrollmentId,
}: {
  userId: string;
  view: View;
  enrollmentId?: string;
}) {
  const { data } = useSuspenseQuery(studentLearningQuery(userId));
  if (!data.student)
    return (
      <div className="portal-page">
        <PortalHeading
          title="My learning home"
          description="Your curiosity adventure starts here."
        />
        <p className="my-5 text-muted-foreground">
          Your account does not have a linked student journey yet.
        </p>
        <Button asChild>
          <Link to="/journey">
            Start my journey
            <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  return (
    <div className="portal-page">
      {view === "home" ? (
        <StudentHome data={data} />
      ) : view === "courses" ? (
        <StudentCourses data={data} />
      ) : view === "week" ? (
        <StudentWeek data={data} {...(enrollmentId ? { enrollmentId } : {})} />
      ) : view === "worksheet" ? (
        <StudentWorksheet data={data} userId={userId} {...(enrollmentId ? { enrollmentId } : {})} />
      ) : view === "journal" ? (
        <StudentJournal data={data} userId={userId} />
      ) : (
        <StudentProfile data={data} />
      )}
    </div>
  );
}

export function PortalHeading({ title, description }: { title: string; description: string }) {
  return (
    <header className="portal-heading">
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}
function Panel({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`portal-panel ${className}`}>
      <h2 className="portal-eyebrow mb-3">{title}</h2>
      {children}
    </section>
  );
}
function latestSelf(data: StudentLearning) {
  return [...(data.compass?.results ?? [])]
    .reverse()
    .find((r) => asRespondent(r.respondent) === "student");
}

function StudentHome({ data }: { data: StudentLearning }) {
  const student = data.student;
  const { enrollment, course, lesson } = chooseWeeklyCourse(data);
  const latest = latestSelf(data);
  const journey = computeJourney(data.ladder.levels, data.ladder.courses, new Set(data.completed));
  const traits = latest ? strengthsAndGrowth(latest) : null;
  if (!student) return null;
  return (
    <>
      {lesson && (
        <section className="portal-nudge">
          <p className="portal-eyebrow">This week's next step</p>
          <p className="mt-2">
            Hi {student.name.split(" ")[0]}! <b>{lesson.worksheet_label}</b> is ready. Try just the
            first part — your questions are welcome.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link
                to="/student/worksheet"
                search={enrollment ? { enrollment: enrollment.id } : {}}
              >
                Open worksheet
              </Link>
            </Button>
            <Button size="sm" variant="secondary" asChild>
              <Link
                to="/student/worksheet"
                search={enrollment ? { enrollment: enrollment.id } : {}}
              >
                Ask my teacher
              </Link>
            </Button>
          </div>
        </section>
      )}
      <section className="portal-student-identity">
        <div className="portal-avatar">{student.name.charAt(0)}</div>
        <div className="min-w-0 flex-1">
          <h1>{student.name}</h1>
          <div className="portal-meta">
            {student.age != null && (
              <span>
                <b>Age</b> {student.age}
              </span>
            )}
            <span>
              <b>Center / class</b>{" "}
              {enrollment?.listing?.location ||
                (enrollment?.listing?.format === "online" ? "Virtual" : "Not enrolled yet")}
            </span>
            {enrollment?.listing?.provider?.display_name && (
              <span>
                <b>Teacher / provider</b> {enrollment.listing.provider.display_name}
              </span>
            )}
          </div>
        </div>
        <Button asChild disabled={!enrollment}>
          <Link to="/student/week" search={enrollment ? { enrollment: enrollment.id } : {}}>
            Go to this week
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>
      <div className="portal-columns">
        <Panel title="Courses">
          <p className="text-sm">{journeySummary(journey.totalDone, journey.current, journey.totalCourses)}</p>
          <Progress value={(journey.totalDone / Math.max(journey.totalCourses, 1)) * 100} className="my-3" />
          {data.enrollments.map((e) => (
            <p key={e.id} className="mb-2 text-sm">
              {data.ladder.courses.find((c) => c.id === e.listing?.course_id)?.title ??
                e.listing?.title}{" "}
              · {data.completed.includes(e.listing?.course_id ?? "") ? "Complete" : "In progress"}
            </p>
          ))}
          <Button asChild variant="link" className="px-0">
            <Link to="/student/courses">
              See all courses
              <ArrowRight />
            </Link>
          </Button>
        </Panel>
        <Panel title="Latest session">
          <h3 className="font-bold">
            {course
              ? `${course.title}${lesson ? ` · Week ${lesson.week_number} — ${lesson.title}` : ""}`
              : "Your next adventure"}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {lesson
              ? `${lesson.worksheet_label} · ${data.worksheets.find((w) => w.lesson_id === lesson.id)?.submitted ? "Submitted" : "Ready to explore"}`
              : "Find a course to begin learning with Questions Camp."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {lesson && (
              <Button size="sm" asChild>
                <Link
                  to="/student/worksheet"
                  search={enrollment ? { enrollment: enrollment.id } : {}}
                >
                  Open worksheet 2.1
                </Link>
              </Button>
            )}
            <Button size="sm" variant="secondary" asChild>
              <Link to="/student/journal">My journal</Link>
            </Button>
          </div>
        </Panel>
      </div>
      <div className="portal-columns">
        <Panel title="What I'm great at">
          <div className="flex flex-wrap gap-2">
            {traits?.strengths.map((d) => (
              <span className="portal-pill" key={d.key}>
                {d.name}
              </span>
            )) ?? (
              <p className="text-sm text-muted-foreground">
                Discover your thinking strengths with the Curiosity Compass.
              </p>
            )}
          </div>
          <Button asChild variant="link" className="mt-3 px-0">
            <Link to="/student/profile">
              My Curiosity Profile
              <Compass />
            </Link>
          </Button>
        </Panel>
        <Panel title="Growing now">
          <div className="flex flex-wrap gap-2">
            {traits?.growth.map((d) => (
              <span className="portal-pill portal-pill-gold" key={d.key}>
                {d.name}
              </span>
            )) ?? (
              <p className="text-sm text-muted-foreground">Every question is a chance to grow.</p>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">The goal is growth, not ranking.</p>
        </Panel>
      </div>
    </>
  );
}

function StudentCourses({ data }: { data: StudentLearning }) {
  const j = computeJourney(data.ladder.levels, data.ladder.courses, new Set(data.completed));
  return (
    <>
      <PortalHeading
        title="My Courses"
        description="One step at a time — grow your curiosity through the five-level ladder."
      />
      <Panel title="My enrolled courses">
        {data.enrollments.length ? (
          data.enrollments.map((e) => {
            const c = data.ladder.courses.find((x) => x.id === e.listing?.course_id);
            const done = data.completed.includes(c?.id ?? "");
            const art = courseArtwork(c);
            return (
              <article className="portal-course-row" key={e.id}>
                <img src={art.src} alt={art.alt} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{c?.title ?? e.listing?.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    L{c?.level_number} · {e.listing?.format === "online" ? "Virtual" : "In-Person"}{" "}
                    · {e.listing?.location || e.listing?.provider?.display_name}
                  </p>
                  <span className="portal-pill mt-2">{done ? "Completed" : "Active"}</span>
                </div>
                <Button size="sm" variant={done ? "secondary" : "default"} asChild>
                  <Link to="/student/week" search={{ enrollment: e.id }}>
                    {done ? "Review" : "Continue"}
                  </Link>
                </Button>
              </article>
            );
          })
        ) : (
          <p className="text-sm text-muted-foreground">You are not enrolled in a course yet.</p>
        )}
      </Panel>
      <Panel title="Ladder · one step at a time, in order">
        <div className="portal-list">
          {j.progress.map((p) => (
            <div className="portal-list-row" key={p.level.number}>
              <span className={`level-badge level-tone-${p.level.number}`}>L{p.level.number}</span>
              <div className="flex-1">
                <b>{p.level.name}</b>
                <p className="text-xs text-muted-foreground">
                  {p.doneCount} of 3 courses ·{" "}
                  {p.status === "locked"
                    ? `Unlocks when you finish Level ${p.level.number - 1}`
                    : p.status === "completed"
                      ? "Completed"
                      : "In progress"}
                </p>
              </div>
              <span className="portal-pill">
                {p.status === "locked"
                  ? "Locked"
                  : p.status === "completed"
                    ? "Complete"
                    : "Current level"}
              </span>
            </div>
          ))}
        </div>
        <Button asChild variant="link" className="mt-2 px-0">
          <Link to="/journey">
            My Curiosity Journey
            <ArrowRight />
          </Link>
        </Button>
      </Panel>
      <Panel title="Assessment & insights">
        <CompassSummary studentId={data.student?.id ?? ""} canTake />
      </Panel>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">Ready for your next course?</p>
        <Button asChild>
          <Link to="/">
            Browse courses
            <ArrowRight />
          </Link>
        </Button>
      </div>
      {data.student && <LearningEvidence studentId={data.student.id} />}
    </>
  );
}

function CoursePicker({
  data,
  enrollmentId,
  target,
}: {
  data: StudentLearning;
  enrollmentId?: string;
  target: "/student/week" | "/student/worksheet";
}) {
  const { enrollment } = chooseWeeklyCourse(data, enrollmentId);
  if (data.enrollments.length < 2) return null;
  return (
    <nav className="portal-course-tabs" aria-label="Choose my course">
      {data.enrollments.map((e) => {
        const c = data.ladder.courses.find((x) => x.id === e.listing?.course_id);
        const art = courseArtwork(c);
        return (
          <Link
            className={`portal-course-tab ${e.id === enrollment?.id ? "is-current" : ""}`}
            key={e.id}
            to={target}
            search={{ enrollment: e.id }}
          >
            <img src={art.src} alt={art.alt} />
            <span>
              <b>{c?.title ?? e.listing?.title}</b>
              <small>
                L{c?.level_number} ·{" "}
                {data.completed.includes(c?.id ?? "") ? "Completed" : "In progress"}
              </small>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function StudentWeek({ data, enrollmentId }: { data: StudentLearning; enrollmentId?: string }) {
  const [weekNumber, setWeekNumber] = useState<number>();
  const { enrollment, course, lesson } = chooseWeeklyCourse(data, enrollmentId, weekNumber);
  const support =
    data.classroom.support.find(
      (s) => s.listing_id === enrollment?.listing?.id && s.student_record_id === data.student?.id,
    )?.mode ?? "Core";
  const catches = data.classroom.attendance.filter(
    (a) =>
      a.student_record_id === data.student?.id &&
      a.status === "absent" &&
      !a.catch_up_done &&
      data.classroom.sessions.some(
        (s) => s.id === a.session_id && s.listing_id === enrollment?.listing?.id,
      ),
  );
  return (
    <>
      <PortalHeading
        title={
          course ? `${course.title}${lesson ? ` · Week ${lesson.week_number}` : ""}` : "This Week"
        }
        description={
          lesson
            ? `${lesson.title} · ${lesson.worksheet_label.toLowerCase()}`
            : "Your weekly learning adventure."
        }
      />
      <CoursePicker
        data={data}
        {...(enrollmentId ? { enrollmentId } : {})}
        target="/student/week"
      />
      {course && (
        <WeekPicker
          data={data}
          courseId={course.id}
          selected={lesson?.week_number}
          onChange={setWeekNumber}
        />
      )}
      {enrollment?.listing?.format === "online" && (
        <MeetingLink userId={data.student?.user_id ?? ""} listingId={enrollment.listing.id} />
      )}
      {catches.map((a) => (
        <section key={a.id} className="portal-nudge">
          <h2 className="font-bold">Catch-up before your next session</h2>
          <p className="mt-2">
            {data.classroom.sessions.find((s) => s.id === a.session_id)?.summary ||
              "Review the lesson and worksheet from the session you missed. Your teacher can help you take the next step."}
          </p>
        </section>
      ))}
      {!lesson ? (
        <NoLesson enrolled={!!enrollment} />
      ) : (
        <>
          <section className="portal-panel">
            <div className="portal-meta">
              <span>
                <b>Mode</b> {enrollment?.listing?.format === "online" ? "Virtual" : "In-Person"}
              </span>
              <span>
                <b>Where</b> {enrollment?.listing?.location || "Online"}
              </span>
              {enrollment?.listing?.schedule && (
                <span>
                  <b>When</b> {enrollment.listing.schedule}
                </span>
              )}
            </div>
            <div className="portal-question">
              <b>Big question:</b> {lesson.big_question}
            </div>
            <h2 className="my-4 text-base font-bold">This week's activities</h2>
            <div className="portal-list">
              {[
                "Recap & the three checks",
                "Claim or Proof?",
                "Strong or Weak? + Start My Truth Test",
                "Reflect & journal",
              ].map((title, i) => (
                <div className="portal-list-row" key={title}>
                  <span className="portal-step">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <b>{title}</b>
                    <p className="text-xs text-muted-foreground">
                      {i === 0
                        ? "with your teacher"
                        : i === 1
                          ? "sort the cards"
                          : i === 2
                            ? lesson.worksheet_label
                            : "Your thinking, in your own words"}
                    </p>
                  </div>
                  {i === 0 ? (
                    <span className="portal-pill">In class</span>
                  ) : (
                    <Button asChild size="sm" variant={i === 3 ? "secondary" : "default"}>
                      {i === 3 ? (
                        <Link to="/student/journal">Journal</Link>
                      ) : (
                        <Link
                          to="/student/worksheet"
                          search={enrollment ? { enrollment: enrollment.id } : {}}
                        >
                          Open
                        </Link>
                      )}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
          <p className="my-3 text-sm text-muted-foreground">
            {support} · learning support selected by your teacher
          </p>
          <ConceptLesson concept={lesson.concept} />
          <Button asChild>
            <Link to="/student/worksheet" search={enrollment ? { enrollment: enrollment.id } : {}}>
              Start My Truth Test
              <ArrowRight />
            </Link>
          </Button>
        </>
      )}
    </>
  );
}
function WeekPicker({
  data,
  courseId,
  selected,
  onChange,
}: {
  data: StudentLearning;
  courseId: string;
  selected: number | undefined;
  onChange: (week: number) => void;
}) {
  const lessons = data.lessons.filter((l) => l.course_id === courseId);
  if (lessons.length < 2) return null;
  return (
    <div className="my-4 max-w-md">
      <Label htmlFor="choose-week">Weekly lesson</Label>
      <select
        id="choose-week"
        className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
        value={selected ?? ""}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {lessons.map((l) => (
          <option key={l.id} value={l.week_number}>
            Week {l.week_number} · {l.title}
          </option>
        ))}
      </select>
    </div>
  );
}
function NoLesson({ enrolled }: { enrolled: boolean }) {
  return (
    <div className="py-8">
      <p className="mb-4 text-muted-foreground">
        {enrolled
          ? "Weekly materials for this course are not available yet. Your saved course and Journey are unchanged."
          : "Enrol in a Questions Camp course to open its weekly activities."}
      </p>
      <Button asChild variant="secondary">
        <Link to="/student/courses">My Courses</Link>
      </Button>
    </div>
  );
}
function ConceptLesson({ concept }: { concept: string }) {
  const [step, setStep] = useState(0);
  const frames = [
    "Proof is something you can check.",
    "Can you check it? Look for something you can observe or measure.",
    "Would they really know? Think about how the source found out.",
    "Is there more than one? Compare independent sources or repeat the check.",
  ];
  return (
    <Panel title="Concept mini-lesson — the three checks">
      <div className="portal-mini-lesson">
        <span className="portal-eyebrow">
          {step === 0 ? "The concept, explained" : `Check ${step} of 3`}
        </span>
        <BookOpen className="my-4 size-9 text-primary" />
        <p className="text-lg font-bold" aria-live="polite">
          {frames[step]}
        </p>
        <div className="mt-5 flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Previous
          </Button>
          <span className="text-xs">{step + 1} / 4</span>
          <Button size="sm" disabled={step === 3} onClick={() => setStep(step + 1)}>
            Next
            <ArrowRight className="size-3" />
          </Button>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-bold text-primary">
          Full notes · the three checks
        </summary>
        <p className="mt-2 text-muted-foreground">{concept}</p>
        <p className="portal-scaffold mt-2">
          Weak: “my friend said so.” → Strong: “three measurements all agree.”
        </p>
      </details>
    </Panel>
  );
}

function StudentWorksheet({
  data,
  userId,
  enrollmentId,
}: {
  data: StudentLearning;
  userId: string;
  enrollmentId?: string;
}) {
  const [weekNumber, setWeekNumber] = useState<number>();
  const selected = chooseWeeklyCourse(data, enrollmentId, weekNumber);
  return (
    <>
      <PortalHeading
        title={selected.lesson?.worksheet_label ?? "My Worksheet"}
        description={
          selected.course
            ? `${selected.course.title} · Start My Truth Test`
            : "Explore a claim and the proof behind it."
        }
      />
      <CoursePicker
        data={data}
        {...(enrollmentId ? { enrollmentId } : {})}
        target="/student/worksheet"
      />
      {selected.course && (
        <WeekPicker
          data={data}
          courseId={selected.course.id}
          selected={selected.lesson?.week_number}
          onChange={setWeekNumber}
        />
      )}
      {selected.lesson && data.student ? (
        <WorksheetForm
          key={selected.lesson.id}
          data={data}
          userId={userId}
          lesson={selected.lesson}
          studentId={data.student.id}
        />
      ) : (
        <NoLesson enrolled={!!selected.enrollment} />
      )}
    </>
  );
}
function WorksheetForm({
  data,
  userId,
  lesson,
  studentId,
}: {
  data: StudentLearning;
  userId: string;
  lesson: StudentLearning["lessons"][number];
  studentId: string;
}) {
  const existing = data.worksheets.find((w) => w.lesson_id === lesson.id);
  const [paper, setPaper] = useState(false);
  const [photoPath, setPhotoPath] = useState(existing?.photo_path ?? null);
  const [uploading, setUploading] = useState(false);
  const review = data.classroom.reviews.find((r) => r.worksheet_id === existing?.id);
  const currentReview = review && existing && isCurrentReview(review, existing);
  const mode =
    data.classroom.support.find(
      (s) =>
        s.student_record_id === studentId &&
        data.enrollments.some(
          (e) => e.listing?.id === s.listing_id && e.listing.course_id === lesson.course_id,
        ),
    )?.mode ?? "Core";
  const [values, setValues] = useState({
    claim_example: existing?.claim_example ?? "",
    proof_example: existing?.proof_example ?? "",
    truth_claim: existing?.truth_claim ?? "",
    checkable_proof: existing?.checkable_proof ?? "",
    teacher_question: existing?.teacher_question ?? "",
  });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (submitted: boolean) => {
      if (submitted && !validWorksheetClaim(values.truth_claim))
        throw new Error("Add your Truth Test claim first.");
      const r = await supabase.from("student_worksheets").upsert(
        {
          student_record_id: studentId,
          lesson_id: lesson.id,
          ...values,
          photo_path: photoPath,
          submitted,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "student_record_id,lesson_id" },
      ).select("id").single();
      if (r.error) throw r.error;
    },
    onSuccess: (_, submitted) => {
      qc.invalidateQueries({ queryKey: ["student-learning", userId] });
      qc.invalidateQueries({ queryKey: ["learning-evidence", studentId] });
      toast.success(
        submitted ? "Submitted — saved for your teacher to review." : "Worksheet draft saved.",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });
  async function downloadSheet() {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF();
    pdf.setFontSize(18);
    pdf.text(lesson.worksheet_label + " — My Truth Test", 15, 22);
    pdf.setFontSize(11);
    let y = 40;
    for (const text of [
      lesson.big_question,
      "Can you check it? Would they really know? Is there more than one?",
      "A statement that was a Claim:",
      "A statement that was Proof:",
      "My claim:",
      "One piece of proof I could check:",
    ]) {
      pdf.text(pdf.splitTextToSize(text, 180), 15, y);
      y += 35;
    }
    pdf.save("Questions-Camp-Truth-Test.pdf");
  }
  return (
    <>
      <section className="portal-panel">
        <h2 className="font-bold">How do you want to work on worksheet 2.1?</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Worksheet mode">
          <Button
            size="sm"
            variant={!paper ? "default" : "secondary"}
            aria-pressed={!paper}
            onClick={() => setPaper(false)}
          >
            On the computer
          </Button>
          <Button
            size="sm"
            variant={paper ? "default" : "secondary"}
            aria-pressed={paper}
            onClick={() => setPaper(true)}
          >
            On a printed sheet
          </Button>
        </div>
        {paper && (
          <div className="portal-scaffold mt-4">
            <p>Do it by hand, add a photo, and type your Truth Test claim below.</p>
            <div className="my-3">
              <Label htmlFor="worksheet-photo">
                Paper worksheet photo · JPG, PNG or WebP, up to 10 MB
              </Label>
              <Input
                id="worksheet-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading || save.isPending}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (
                    file.size > 10 * 1024 * 1024 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
                  ) {
                    toast.error("Choose a JPG, PNG or WebP image no larger than 10 MB.");
                    return;
                  }
                  setUploading(true);
                  const ext =
                    file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
                  const path = `worksheets/${studentId}/${lesson.id}/${crypto.randomUUID()}.${ext}`;
                  const r = await supabase.storage.from("learning-files").upload(path, file);
                  setUploading(false);
                  if (r.error) {
                    toast.error(r.error.message);
                    return;
                  }
                  setPhotoPath(path);
                  toast.success("Photo added — save or submit your worksheet to keep it.");
                }}
              />
              {uploading && <p role="status">Uploading photo…</p>}
              {photoPath && (
                <p role="status" className="mt-2 text-sm text-primary">
                  Photo attached
                </p>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="mt-2"
              onClick={() =>
                downloadSheet().catch(() => toast.error("Could not download worksheet."))
              }
            >
              <Download className="size-4" />
              Download blank worksheet
            </Button>
          </div>
        )}
      </section>
      <form
        className="portal-panel"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(true);
        }}
      >
        <div className="portal-question">
          <b>Big question:</b> {lesson.big_question}
        </div>
        <h2 className="mb-3 mt-5 font-bold">The three checks for strong proof</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          {["Can you check it?", "Would they really know?", "Is there more than one?"].map((q) => (
            <label key={q} className="flex items-center gap-2">
              <input type="checkbox" />
              {q}
            </label>
          ))}
        </div>
        {mode !== "Expert" && (
          <p className="portal-scaffold my-4">
            Weak: “my friend said so.” → Strong: “three measurements all agree.”
          </p>
        )}
        {mode === "Supported" && (
          <p className="portal-scaffold my-4">
            Take one check at a time. What could you observe or measure? Who found out, and how?
            Could you repeat the check or compare another source?
          </p>
        )}
        <h2 className="mb-3 font-bold">Claim or Proof?</h2>
        {(
          [
            ["claim_example", "A statement that was a Claim:"],
            ["proof_example", "A statement that was Proof:"],
            ["truth_claim", "My claim:"],
            ["checkable_proof", "One piece of proof I could check:"],
            ["teacher_question", "A question for my teacher (optional):"],
          ] as const
        ).map(([key, label], i) => (
          <div key={key} className="mb-4">
            {i === 2 && <h2 className="mb-3 mt-5 font-bold">Start My Truth Test</h2>}
            <Label htmlFor={key}>{label}</Label>
            <Textarea
              id={key}
              className="mt-2"
              maxLength={2000}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={save.isPending || uploading}>
            Submit my work
            <Check className="size-4" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={save.isPending || uploading}
            onClick={() => save.mutate(false)}
          >
            Save draft
          </Button>
          <span className="text-xs text-muted-foreground" role="status">
            {save.isPending
              ? "Saving…"
              : existing?.submitted
                ? "Submitted · saved"
                : existing
                  ? "Draft saved"
                  : ""}
          </span>
        </div>
      </form>
      {existing?.photo_path && (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            openLearningFile(existing.photo_path ?? "").catch((e: Error) => toast.error(e.message))
          }
        >
          View saved paper worksheet
        </Button>
      )}
      {review && (
        <section className="portal-panel">
          <h2 className="portal-eyebrow mb-3">Teacher feedback</h2>
          {!currentReview && (
            <p className="mb-2 text-sm text-muted-foreground">
              Feedback on an earlier version — your latest work is awaiting review.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {[
              ["Claim vs proof", review.claim_proof],
              ["Checkable claim", review.checkable_claim],
              ["Evidence", review.evidence],
            ].map(([label, value]) => (
              <span className="portal-pill" key={label}>
                {label}: {value}
              </span>
            ))}
          </div>
          {currentReview && reviewedEvidence(review) === 3 && (
            <p className="mt-3 font-bold text-primary">
              <Check className="mr-1 inline size-4" />
              Evidence Builder · earned through teacher-reviewed work
            </p>
          )}
          <p className="mt-3 whitespace-pre-line">{review.feedback}</p>
          {review.teacher_reply && (
            <>
              <h3 className="mt-4 font-bold">Your teacher's answer</h3>
              <p className="mt-2 whitespace-pre-line">{review.teacher_reply}</p>
            </>
          )}
        </section>
      )}
      {data.compass?.enrolled && latestSelf(data) && <StudentDaVinci studentId={studentId} />}
      <Button asChild variant="secondary">
        <Link to="/student/journal">
          Reflect in My Journal
          <ArrowRight />
        </Link>
      </Button>
    </>
  );
}
function StudentDaVinci({ studentId }: { studentId: string }) {
  const ask = useServerFn(davinciChat);
  const consent = useQuery(consentQuery(studentId));
  const [q, setQ] = useState("");
  const answer = useMutation({
    mutationFn: () => ask({ data: { studentId, respondent: "student", question: q } }),
  });
  if (!hasConsent(consent.data ?? [], "ai_personalization")) return <Panel title="DaVinci is locked"><p className="text-sm text-muted-foreground">Your parent can grant separate AI-personalization consent in family settings.</p></Panel>;
  return (
    <Panel title="DaVinci · your curiosity guide">
      <p className="text-sm text-muted-foreground">
        I give hints; you decide. What's one thing you could check to test your claim?
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) answer.mutate();
        }}
      >
        <Input
          aria-label="Ask DaVinci"
          maxLength={500}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about a next step…"
        />
        <Button disabled={answer.isPending || !q.trim()}>
          <Sparkles className="size-4" />
          Ask
        </Button>
      </form>
      {answer.isPending && (
        <p className="mt-3 text-sm" role="status">
          DaVinci is thinking…
        </p>
      )}
      {answer.data && (
        <p className="portal-scaffold mt-3 whitespace-pre-line">
          {"answer" in answer.data ? answer.data.answer : answer.data.error}
        </p>
      )}
      {answer.isError && (
        <p role="alert" className="mt-3 text-destructive">
          DaVinci couldn't answer right now. Try again later.
        </p>
      )}
    </Panel>
  );
}

function StudentJournal({ data, userId }: { data: StudentLearning; userId: string }) {
  const date = new Date().toISOString().slice(0, 10);
  const existing = data.journals.find((j) => j.journal_date === date);
  const [values, setValues] = useState({
    next_check: existing?.next_check ?? "",
    claim_vs_proof: existing?.claim_vs_proof ?? "",
    confidence: existing?.confidence ?? "",
  });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      if (!data.student) throw new Error("Student account required.");
      const r = await supabase.from("student_journals").upsert(
        {
          student_record_id: data.student.id,
          journal_date: date,
          ...values,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "student_record_id,journal_date" },
      );
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student-learning", userId] });
      toast.success("Saved — part of your progress story, not graded right/wrong.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <PortalHeading
        title="My Journal"
        description="Your thinking travels with you — no right answers, just you."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {(
          [
            [
              "next_check",
              "One thing I'll check before I believe it next time…",
              "Name a real thing you heard, then say which check you’d use. 1–2 sentences. Start: “Next time I hear… I’ll check whether…”",
            ],
            [
              "claim_vs_proof",
              "What was the difference between a claim and proof for me today?",
              "Explain it like you'd tell a friend, with one example of each.",
            ],
            [
              "confidence",
              "How sure am I about my Truth Test claim — and why?",
              "Say strong / medium / not-sure, then the reason using a check.",
            ],
          ] as const
        ).map(([key, prompt, hint]) => (
          <section className="portal-panel" key={key}>
            <Label htmlFor={`journal-${key}`} className="font-bold">
              {prompt}
            </Label>
            <p className="portal-scaffold my-3">
              <b>How to answer:</b> {hint}
            </p>
            <Textarea
              id={`journal-${key}`}
              maxLength={3000}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </section>
        ))}
        <Button disabled={save.isPending}>
          Save journal
          <Check className="size-4" />
        </Button>
        {existing && (
          <span className="ml-3 text-xs text-muted-foreground">
            Saved for {date} · private to you
          </span>
        )}
      </form>
      {data.journals.filter((j) => j.journal_date !== date).length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-bold">My earlier reflections</h2>
          {data.journals
            .filter((j) => j.journal_date !== date)
            .map((j) => (
              <details className="portal-panel" key={j.id}>
                <summary className="cursor-pointer font-bold">{j.journal_date}</summary>
                <p className="mt-3 whitespace-pre-line">{j.next_check}</p>
                <p className="mt-3 whitespace-pre-line">{j.claim_vs_proof}</p>
                <p className="mt-3 whitespace-pre-line">{j.confidence}</p>
              </details>
            ))}
        </section>
      )}
    </>
  );
}
function StudentProfile({ data }: { data: StudentLearning }) {
  const result = latestSelf(data);
  const traits = result ? strengthsAndGrowth(result) : null;
  const studentId = data.student?.id;
  return (
    <>
      <PortalHeading
        title="My Curiosity Profile"
        description="A peek at how you think — from the Curiosity Compass."
      />
      {result ? (
        <>
          <Panel title="Your thinking strengths">
            {traits?.strengths.map((d) => (
              <div key={d.key} className="mb-4">
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <b>{d.name}</b>
                  <span>
                    {fmtScore(d.value)} / 4 · {bandFor(d.value)}
                  </span>
                </div>
                <Progress value={(d.value / 4) * 100} />
              </div>
            ))}
            <p className="text-xs text-muted-foreground">The goal is growth, not ranking.</p>
          </Panel>
          <Panel title="My Curiosity Map">
            <CuriosityRadar result={result} />
          </Panel>
          <Button asChild>
            <Link to="/compass/$resultId" params={{ resultId: result.id }}>
              Open my full Compass report
              <ArrowRight />
            </Link>
          </Button>
        </>
      ) : (
        <p className="my-6 text-muted-foreground">
          Your thinking strengths will appear here after your first Curiosity Compass.
        </p>
      )}
      {studentId && (
        <div className="mt-5">
          <CompassRetakeControl
            studentId={studentId}
            respondent="student"
            access={data.compass?.access.student}
          />
        </div>
      )}
      <Button asChild variant="link" className="mt-4 px-0">
        <Link to="/compass">
          Compass history
          <Compass />
        </Link>
      </Button>
    </>
  );
}

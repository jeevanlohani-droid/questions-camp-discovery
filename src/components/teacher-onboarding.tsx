import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  GraduationCap,
  Upload,
  FileCheck,
  Download,
  LockKeyhole,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  teacherTrainingQuery,
  trainingStages,
  qualifications,
  eligibleQualification,
  stageAvailable,
  moduleNotes,
  explainerFrames,
  plainText,
  downloadTrainingCertificate,
  type TrainingModule,
} from "@/lib/teacher-training";

export function TeacherHome({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(teacherTrainingQuery(userId));
  const [editing, setEditing] = useState(false);
  if (!data) return <TeacherDenied />;
  const name = data.role.profiles.find((p) => p.id === userId)?.display_name ?? "Teacher";
  const passed = data.progress.filter((p) => p.passed_at).length;
  return (
    <div className="portal-page mx-auto">
      {(!data.onboarding?.submitted_at || editing) && (
        <OnboardingForm userId={userId} saved={data.onboarding} onSaved={() => setEditing(false)} />
      )}
      <div className="portal-student-identity">
        <div className="portal-avatar">{name.slice(0, 1)}</div>
        <div className="flex-1">
          <h1>{name}</h1>
          <div className="portal-meta">
            <span className="portal-pill">
              {data.onboarding?.review_status === "approved"
                ? "Certified facilitator"
                : data.onboarding?.certification_requested_at
                  ? "Certification review pending"
                  : "Certification in progress"}
            </span>
            <span>{passed} of 13 modules complete</span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          Edit teacher profile
        </Button>
      </div>
      {data.onboarding?.review_note && (
        <div className="portal-nudge">
          <b>QC review</b>
          <p>{data.onboarding.review_note}</p>
        </div>
      )}
      <div className="portal-columns">
        <section className="portal-panel">
          <h2 className="portal-eyebrow">Ongoing learning</h2>
          {trainingStages.map((stage, index) => (
            <div className="my-3" key={stage.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs">{plainText(stage.title)}</p>
                {data.onboarding?.submitted_at &&
                stageAvailable(
                  index,
                  data.progress.filter((p) => p.passed_at).map((p) => p.module_id),
                ) ? (
                  <Button asChild variant="link" size="sm" className="h-7 px-0">
                    <Link to="/teacher/certification" search={{ course: stage.id }}>
                      Open course <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                ) : (
                  <span className="portal-pill">Locked</span>
                )}
              </div>
              <progress
                className="w-full accent-primary"
                aria-label={plainText(stage.title)}
                value={
                  stage.modules.filter((m) =>
                    data.progress.some((p) => p.module_id === m.id && p.passed_at),
                  ).length
                }
                max={stage.modules.length}
              />
            </div>
          ))}
          <p className="my-3 text-xs text-muted-foreground">{passed} of 13 modules complete</p>
          <Button asChild size="sm">
            <Link to="/teacher/certification">
              Open certification <ArrowRight />
            </Link>
          </Button>
        </section>
        <section className="portal-panel">
          <h2 className="portal-eyebrow">My schedule</h2>
          {data.role.listings.length ? (
            data.role.listings.map((l) => (
              <div key={l.id} className="flex items-center gap-3 border-b border-border py-3">
                <div className="min-w-0 flex-1">
                  <b>{l.schedule || "Schedule to be confirmed"}</b>
                  <p>{l.title}</p>
                  <small className="text-muted-foreground">
                    {l.format} · {l.location}
                  </small>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/teacher/classes/$id" params={{ id: l.id }}>
                    Open
                  </Link>
                </Button>
              </div>
            ))
          ) : (
            <p className="mt-3 text-muted-foreground">No classes scheduled yet.</p>
          )}
        </section>
      </div>
      <section>
        <h2 className="portal-eyebrow mb-3">Classes I'm running</h2>
        <div className="portal-list bg-card">
          {data.role.listings.map((l) => (
            <div className="portal-list-row" key={l.id}>
              <div className="flex-1">
                <b>{l.title}</b>
                <p className="text-muted-foreground">
                  {data.role.enrollments.filter((e) => e.listing_id === l.id).length} students ·{" "}
                  {l.format}
                </p>
              </div>
              <Button asChild size="sm">
                <Link to="/teacher/classes/$id" params={{ id: l.id }}>
                  Open class
                </Link>
              </Button>
            </div>
          ))}
          {!data.role.listings.length && (
            <p className="p-4 text-muted-foreground">No assigned classes yet.</p>
          )}
        </div>
        <Button asChild variant="link" size="sm" className="mt-2 px-0">
          <Link to="/teacher/classes">
            All classes <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  );
}
function TeacherDenied() {
  return (
    <div className="portal-page">
      <h1 className="text-xl font-bold">Teacher access required</h1>
      <p className="my-4">Your account does not have approved teacher access.</p>
      <Button asChild>
        <Link to="/dashboard">Return to family dashboard</Link>
      </Button>
    </div>
  );
}
function OnboardingForm({
  userId,
  saved,
  onSaved,
}: {
  userId: string;
  saved: Tables<"teacher_onboarding"> | null;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const [qualification, setQualification] = useState(saved?.qualification ?? "");
  const [docs, setDocs] = useState({
    id: saved?.id_document ?? null,
    qualification: saved?.qualification_document ?? null,
  });
  const [uploading, setUploading] = useState<string | null>(null);
  async function upload(kind: "id" | "qualification", file?: File) {
    if (!file) return;
    setUploading(kind);
    try {
      const path = `${userId}/${kind}/${crypto.randomUUID()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("teacher-onboarding").upload(path, file);
      if (error) throw error;
      setDocs((d) => ({ ...d, [kind]: path }));
      toast.success("Private document uploaded; save your profile to attach it.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Document upload failed");
    } finally {
      setUploading(null);
    }
  }
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      if (!eligibleQualification(qualification))
        throw new Error("A Bachelor's degree is the minimum requirement.");
      const text = (n: string) => String(form.get(n) ?? "").trim();
      const { error } = await supabase.from("teacher_onboarding").upsert({
        user_id: userId,
        phone: text("phone"),
        date_of_birth: text("date_of_birth") || null,
        qualification,
        experience: text("experience"),
        availability: text("availability"),
        languages: text("languages"),
        emergency_contact: text("emergency_contact"),
        payment_details: text("payment_details"),
        id_document: docs.id,
        qualification_document: docs.qualification,
        submitted_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["teacher-training", userId] });
      toast.success("Teacher profile saved.");
      onSaved();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section className="portal-nudge">
      <h2 className="font-bold">
        Complete your teacher profile{" "}
        <span className="portal-pill portal-pill-gold">
          {saved ? "Edit profile" : "First login"}
        </span>
      </h2>
      <p className="my-3">Welcome! Tell us a bit about you before you begin certification.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(new FormData(e.currentTarget));
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" name="phone" value={saved?.phone} />
          <Field
            label="Date of birth"
            name="date_of_birth"
            value={saved?.date_of_birth ?? ""}
            type="date"
          />
        </div>
        <Label className="my-2 block" htmlFor="qualification">
          Highest qualification * (Bachelor's degree minimum)
        </Label>
        <select
          id="qualification"
          className="h-10 w-full rounded-md border border-input bg-card px-3"
          value={qualification}
          onChange={(e) => setQualification(e.target.value)}
          required
        >
          <option value="">Select…</option>
          {qualifications.map((q) => (
            <option key={q}>{q}</option>
          ))}
          <option>Below bachelor's</option>
        </select>
        {qualification && !eligibleQualification(qualification) && (
          <p role="alert" className="mt-2 text-destructive">
            A Bachelor's degree is the minimum requirement to teach at Questions Camp.
          </p>
        )}
        <Label className="my-2 block" htmlFor="experience">
          Field of study & teaching experience
        </Label>
        <Textarea id="experience" name="experience" defaultValue={saved?.experience} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Availability" name="availability" value={saved?.availability} />
          <Field label="Languages" name="languages" value={saved?.languages} />
          <Field
            label="Emergency contact"
            name="emergency_contact"
            value={saved?.emergency_contact}
          />
          <Field
            label="Payment details (for hours-based pay)"
            name="payment_details"
            value={saved?.payment_details}
          />
        </div>
        <div className="my-4 grid gap-4 sm:grid-cols-2">
          {(["id", "qualification"] as const).map((kind) => (
            <div key={kind}>
              <Label htmlFor={`doc-${kind}`} className="mb-2 block">
                {kind === "id" ? "ID document" : "Qualification / background check"}
              </Label>
              <Input
                id={`doc-${kind}`}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                disabled={Boolean(uploading)}
                onChange={(e) => void upload(kind, e.target.files?.[0])}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {uploading === kind ? (
                  "Uploading…"
                ) : docs[kind] ? (
                  <>
                    <FileCheck className="mr-1 inline size-3" />
                    Private document attached
                  </>
                ) : (
                  <>
                    <Upload className="mr-1 inline size-3" />
                    PDF, JPG or PNG · up to 10 MB
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
        <Button type="submit" disabled={save.isPending || Boolean(uploading)}>
          Save & continue to certification
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          Child-safety details and documents are reviewed before you're endorsed to teach. Only you
          and QC administrators can view these details.
        </p>
      </form>
    </section>
  );
}
function Field({
  label,
  name,
  value,
  type = "text",
}: {
  label: string;
  name: string;
  value: string | undefined;
  type?: string;
}) {
  return (
    <div>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Input id={name} name={name} type={type} defaultValue={value ?? ""} maxLength={2000} />
    </div>
  );
}
export function TeacherCertification({ userId, courseId }: { userId: string; courseId?: string }) {
  const { data } = useSuspenseQuery(teacherTrainingQuery(userId));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const openCourse = (course?: string) =>
    navigate({ to: "/teacher/certification", search: course ? { course } : {} });
  const request = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("request_teacher_certification");
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["teacher-training", userId] });
      toast.success("Certification sent to the QC team for review.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!data) return <TeacherDenied />;
  const passed = data.progress.filter((p) => p.passed_at).map((p) => p.module_id);
  const requestedIndex = trainingStages.findIndex((s) => s.id === courseId);
  const stage =
    requestedIndex >= 0 && stageAvailable(requestedIndex, passed)
      ? trainingStages[requestedIndex]
      : undefined;
  const name = data.role.profiles.find((p) => p.id === userId)?.display_name ?? "Teacher";
  const assigned = data.role.listings.find((l) => l.course_id)?.title;
  return (
    <div className="portal-page mx-auto">
      <div className="portal-heading">
        <h1>Teacher Certification Pathway</h1>
        <p>
          Three self-paced courses — Facilitator Onboarding Parts I & II, then the Virtual Teacher
          Training.
        </p>
      </div>
      {!data.onboarding?.submitted_at ? (
        <div className="portal-nudge">
          <p>Complete your teacher profile to unlock certification.</p>
          <Button asChild className="mt-3">
            <Link to="/teacher">Complete teacher profile</Link>
          </Button>
        </div>
      ) : (
        <>
          <section className="mb-5">
            <h2 className="font-bold">Pathway progress — {passed.length} of 13 modules</h2>
            <progress className="my-3 w-full accent-primary" value={passed.length} max={13} />
            <ol className="space-y-2">
              {trainingStages.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3">
                  <span className="portal-step">
                    {s.modules.every((m) => passed.includes(m.id)) ? "✓" : i + 1}
                  </span>
                  <span className="flex-1">{s.title}</span>
                  <span className="portal-pill">
                    {s.modules.every((m) => passed.includes(m.id))
                      ? "Complete"
                      : stageAvailable(i, passed)
                        ? "Available"
                        : "Locked"}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          {stage ? (
            <>
              <Button variant="ghost" className="mb-3" onClick={() => void openCourse()}>
                <ArrowLeft />
                Back to courses
              </Button>
              <div className="portal-heading">
                <p>
                  {stage.n} · {stage.est}
                </p>
                <h1>{stage.title}</h1>
                <p>{stage.intro}</p>
              </div>
              <section className="mb-5">
                <h2 className="portal-eyebrow mb-2">Course contents</h2>
                <ol className="space-y-2">
                  {stage.modules.map((m) => (
                    <li key={m.id}>
                      <a
                        href={`#training-${m.id}`}
                        className="text-primary underline underline-offset-4"
                      >
                        {plainText(m.title)}
                      </a>
                      <span className="ml-2 text-xs text-muted-foreground">~{m.mins} min</span>
                    </li>
                  ))}
                </ol>
              </section>
              {stage.modules.map((m, i) => (
                <TrainingModuleView
                  key={m.id}
                  module={m}
                  index={i}
                  userId={userId}
                  saved={data.progress.find((p) => p.module_id === m.id)}
                  assignedCourse={assigned ?? ""}
                />
              ))}
              {stage.modules.every((m) => passed.includes(m.id)) && (
                <div className="portal-nudge text-center">
                  <GraduationCap className="mx-auto mb-2 size-8" />
                  <h2 className="font-bold">Course complete — certificate ready</h2>
                  <Button
                    className="mt-3"
                    onClick={() => {
                      const dates = data.progress
                        .filter((p) => stage.modules.some((m) => m.id === p.module_id))
                        .flatMap((p) => (p.passed_at ? [p.passed_at] : []))
                        .sort();
                      void downloadTrainingCertificate(
                        name,
                        stage.title,
                        dates.at(-1) ?? new Date().toISOString(),
                      );
                    }}
                  >
                    <Download />
                    Download certificate
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {trainingStages.map((s, i) => (
                <article
                  key={s.id}
                  className="overflow-hidden rounded-lg border border-border bg-card"
                >
                  <div
                    className={`p-5 ${i === 1 ? "bg-secondary text-secondary-foreground" : i === 2 ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"}`}
                  >
                    <GraduationCap className="mb-4 size-9" />
                    <p className="text-xs">
                      {s.n} · {s.est}
                    </p>
                    <h2 className="mt-1 text-lg font-bold">{s.title}</h2>
                  </div>
                  <div className="p-5">
                    <p className="min-h-24 text-sm text-muted-foreground">{s.intro}</p>
                    <p className="my-3">
                      {s.modules.filter((m) => passed.includes(m.id)).length} of {s.modules.length}{" "}
                      modules complete
                    </p>
                    <Button
                      className="w-full"
                      disabled={!stageAvailable(i, passed)}
                      onClick={() => void openCourse(s.id)}
                    >
                      {stageAvailable(i, passed) ? <BookOpen /> : <LockKeyhole />}
                      {stageAvailable(i, passed) ? "Open course" : "Locked"}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {passed.length === 13 && (
            <div className="portal-nudge mt-5">
              <h2 className="font-bold">All three courses passed</h2>
              <p className="my-2">
                Upload both onboarding documents, then submit for QC review. Training completion
                does not grant new account permissions.
              </p>
              <Button
                disabled={request.isPending || Boolean(data.onboarding?.certification_requested_at)}
                onClick={() => request.mutate()}
              >
                {data.onboarding?.review_status === "approved"
                  ? "Certification approved"
                  : data.onboarding?.certification_requested_at
                    ? "Certification review pending"
                    : "Submit for certification"}
              </Button>
              {data.onboarding?.review_status === "approved" && (
                <p className="mt-3 font-bold">QC Virtual Facilitator — endorsed</p>
              )}
            </div>
          )}
        </>
      )}
      <p className="mt-6 text-muted-foreground">
        Questions about certification or delivery?{" "}
        <a className="underline" href="mailto:info@questionscamp.com">
          Contact the QC team
        </a>
        .
      </p>
    </div>
  );
}
function TrainingModuleView({
  module,
  index,
  userId,
  saved,
  assignedCourse,
}: {
  module: TrainingModule;
  index: number;
  userId: string;
  saved: Tables<"teacher_training_progress"> | undefined;
  assignedCourse: string;
}) {
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<number[]>(saved?.answers ?? []);
  const [reflection, setReflection] = useState(saved?.reflection ?? "");
  const [frame, setFrame] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const frames = explainerFrames(module.id);
  const save = useMutation({
    mutationFn: async (readOnly: boolean) => {
      const { data, error } = await supabase.rpc("teacher_training_action", {
        p_module: module.id,
        ...(readOnly ? {} : { p_answers: answers, p_reflection: reflection }),
      });
      if (error) throw error;
      return { row: data, readOnly };
    },
    onSuccess: async ({ row, readOnly }) => {
      await qc.invalidateQueries({ queryKey: ["teacher-training", userId] });
      if (!readOnly)
        setResult(
          row.passed_at
            ? `Passed — ${row.score}%. Module complete.`
            : `Not yet — ${row.score}%. Review and retry (75% to pass).`,
        );
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <details
      id={`training-${module.id}`}
      className="mb-3 scroll-mt-28 rounded-lg border border-border bg-card"
      open
    >
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 p-4 font-bold">
        <span>{plainText(module.title)}</span>
        <span className="portal-pill">
          {saved?.passed_at ? "Complete" : `Module ${index + 1} · ~${module.mins} min`}
        </span>
      </summary>
      <div className="border-t border-border p-4">
        {frames.length > 0 && (
          <div className="portal-mini-lesson mb-4 text-center">
            <div className="mb-3 text-4xl" aria-hidden>
              {frames[frame]?.[0]}
            </div>
            <h3 className="text-lg font-bold">{frames[frame]?.[1]}</h3>
            <p className="my-3" dangerouslySetInnerHTML={{ __html: frames[frame]?.[2] ?? "" }} />
            <div className="flex items-center justify-center gap-4">
              <Button
                size="icon"
                variant="outline"
                aria-label="Previous explainer frame"
                disabled={frame === 0}
                onClick={() => setFrame((f) => f - 1)}
              >
                <ArrowLeft />
              </Button>
              <span>
                {frame + 1} / {frames.length}
              </span>
              <Button
                size="icon"
                variant="outline"
                aria-label="Next explainer frame"
                disabled={frame === frames.length - 1}
                onClick={() => setFrame((f) => f + 1)}
              >
                <ArrowRight />
              </Button>
            </div>
          </div>
        )}
        <div
          className="training-notes"
          dangerouslySetInnerHTML={{ __html: moduleNotes(module, assignedCourse) }}
        />
        {!saved?.read_at ? (
          <Button className="my-4" disabled={save.isPending} onClick={() => save.mutate(true)}>
            I've read this — unlock knowledge check
          </Button>
        ) : (
          <form
            className="mt-5 border-t border-border pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(false);
            }}
          >
            <h3 className="mb-4 font-bold">Knowledge check · 75% to pass</h3>
            {module.quiz.map((q, i) => (
              <fieldset className="mb-5" key={i}>
                <legend className="mb-2 font-bold">
                  {i + 1}. {plainText(q.q)}
                </legend>
                {q.o.map((o, j) => (
                  <label key={j} className="mb-2 flex cursor-pointer items-start gap-2">
                    <input
                      type="radio"
                      className="mt-1 accent-primary"
                      name={`${module.id}-${i}`}
                      value={j}
                      required
                      checked={answers[i] === j}
                      onChange={() =>
                        setAnswers((old) => {
                          const next = [...old];
                          next[i] = j;
                          return next;
                        })
                      }
                    />
                    <span>{plainText(o)}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            <Label htmlFor={`reflection-${module.id}`}>
              Reflection (not graded): {module.reflect.map(plainText).join(" ")}
            </Label>
            <Textarea
              className="my-3"
              id={`reflection-${module.id}`}
              maxLength={10000}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
            />
            <Button type="submit" disabled={save.isPending}>
              Submit quiz
            </Button>
            {result && (
              <p className="mt-3 font-bold" role="status">
                {result}
              </p>
            )}
          </form>
        )}
      </div>
    </details>
  );
}

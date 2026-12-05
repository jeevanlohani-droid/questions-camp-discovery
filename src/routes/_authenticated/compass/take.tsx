import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { CompassRetakeControl } from "@/components/compass-retake-control";
import { asRespondent, compassStudentQuery, DIMENSIONS, ETHICS_NOTE, INTRO, itemsFor, SCALE, VERSION_LABEL, type DimensionKey, type Respondent } from "@/lib/compass";


export const Route = createFileRoute("/_authenticated/compass/take")({
  validateSearch: (s: Record<string, unknown>): { student: string; version?: Respondent } => ({ student: typeof s["student"] === "string" ? s["student"] : "", ...(s["version"] === "parent" ? { version: "parent" as const } : {}) }),
  loaderDeps: ({ search }) => ({ student: search.student }),
  loader: ({ context, deps }) => (deps.student ? context.queryClient.ensureQueryData(compassStudentQuery(deps.student)) : null),
  head: () => ({
    meta: [
      { title: "Take the Curiosity Compass — QuestionsCamp" },
      { name: "description", content: "A short, kid-friendly curiosity questionnaire." },
      { property: "og:title", content: "Take the Curiosity Compass — QuestionsCamp" },
      { property: "og:description", content: "28 quick questions across seven curiosity dimensions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <div className="p-10"><Button asChild variant="outline"><Link to="/compass">Back</Link></Button><p className="mt-4" role="alert">Could not load the Compass. Please refresh.</p></div>,
  notFoundComponent: () => <div className="p-10"><Button asChild variant="outline"><Link to="/compass">Back</Link></Button><p className="mt-4">Child not found.</p></div>,
  component: Take,
});

function Take() {
  const { student, version } = Route.useSearch();
  if (!student) return <div className="p-10"><p>Choose a child first.</p><Button asChild className="mt-4"><Link to="/compass">Back to Compass</Link></Button></div>;
  return <Questionnaire key={`${student}-${version ?? "student"}`} studentId={student} respondent={asRespondent(version)} />;
}

const INFO_FIELDS = [
  { key: "grade", label: "Grade" },
  { key: "age", label: "Age" },
  { key: "school", label: "School" },
  { key: "gender", label: "Gender (optional)" },
] as const;
type Info = Record<(typeof INFO_FIELDS)[number]["key"], string>;

function Questionnaire({ studentId, respondent }: { studentId: string; respondent: Respondent }) {
  const { data } = useSuspenseQuery(compassStudentQuery(studentId));
  const ITEMS = itemsFor(respondent);
  const [step, setStep] = useState(-1);
  const [info, setInfo] = useState<Info>(() => {
    const prev = ([...data.results].reverse().find((r) => r.info && Object.keys(r.info as object).length)?.info ?? {}) as Partial<Info>;
    return { grade: prev.grade ?? "", age: data.student?.age != null ? String(data.student.age) : prev.age ?? "", school: prev.school ?? "", gender: prev.gender ?? "" };
  });
  const [answers, setAnswers] = useState<(number | undefined)[]>(() => ITEMS.map(() => undefined));
  const nav = useNavigate();
  const qc = useQueryClient();
  const submit = useMutation({
    mutationFn: async () => {
      const payload = {} as Record<DimensionKey, number[]>;
      for (const d of DIMENSIONS) payload[d.key] = d.questions.map(() => 0);
      ITEMS.forEach((it, idx) => { payload[it.dim.key][it.i] = answers[idx] ?? 0; });
      const r = await supabase.rpc("submit_compass", { _student_id: studentId, _answers: payload, _respondent: respondent, _info: info });
      if (r.error) throw r.error;
      return r.data;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["compass"] });
      qc.invalidateQueries({ queryKey: ["compass-home"] });
      nav({ to: "/compass/$resultId", params: { resultId: id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const backToList = <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/compass"><ArrowLeft className="size-4" />Back</Link></Button>;
  if (!data.student) return <div className="p-10">{backToList}<p>This child isn't on your account.</p></div>;
  if (!data.access[respondent].allowed) return <div className="mx-auto max-w-2xl px-4 py-10">{backToList}<h1 className="font-display text-3xl font-semibold">Curiosity Compass</h1><div className="mt-6"><CompassRetakeControl studentId={studentId} respondent={respondent} access={data.access[respondent]} /></div></div>;
  if (step < 0)
    return (
      <div className="mx-auto max-w-2xl px-4 py-10" data-testid="compass-intro">
        {backToList}
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Curiosity Compass · {data.student.name}</p>
        <p className="mt-2 inline-block rounded-full bg-muted px-3 py-1 text-sm font-medium">{VERSION_LABEL[respondent]}</p>
        <h1 className="mt-4 font-display text-3xl font-semibold">Before you start</h1>
        <p className="mt-3 text-lg">{INTRO[respondent]}</p>
        <p className="mt-4 rounded-md border border-border bg-card p-3 text-sm text-muted-foreground">{ETHICS_NOTE}</p>
        <h2 className="mt-6 font-semibold">About {respondent === "parent" ? "your child" : "you"} <span className="font-normal text-muted-foreground">— optional, you can skip any of these</span></h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {INFO_FIELDS.map((f) => (
            <div key={f.key}>
              <Label htmlFor={`info-${f.key}`}>{f.label}</Label>
              <Input id={`info-${f.key}`} maxLength={80} value={info[f.key]} onChange={(e) => setInfo({ ...info, [f.key]: e.target.value })} />
            </div>
          ))}
        </div>
        <Button className="mt-8" onClick={() => setStep(0)}>Start the questions</Button>
      </div>
    );
  const item = ITEMS[step];
  if (!item) return null;
  const value = answers[step];
  const last = step === ITEMS.length - 1;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">Curiosity Compass · {data.student.name} · {VERSION_LABEL[respondent]}</p>
      <Progress className="mt-3" value={((step + (value ? 1 : 0)) / ITEMS.length) * 100} aria-label="Questionnaire progress" />
      <p className="mt-2 text-sm text-muted-foreground">Question {step + 1} of {ITEMS.length}</p>
      <h1 className="mt-6 font-display text-3xl font-semibold" data-testid="compass-question">{item.q}</h1>
      <div className="mt-6 grid gap-2 sm:grid-cols-4" role="radiogroup" aria-label="How often?">
        {SCALE.map((label, i) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={value === i + 1}
            onClick={() => { const next = [...answers]; next[step] = i + 1; setAnswers(next); if (!last) setTimeout(() => setStep(step + 1), 150); }}
            className={`rounded-lg border-2 p-4 text-center font-medium transition-colors ${value === i + 1 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary"}`}
          >
            <span className="block text-2xl">{i + 1}</span>{label}
          </button>
        ))}
      </div>
      <div className="mt-8 flex justify-between">
        <Button variant="outline" onClick={() => { if (step === 0) nav({ to: "/compass" }); else setStep(step - 1); }}><ArrowLeft className="size-4" />Back</Button>
        {last ? (
          <Button disabled={answers.some((a) => !a) || submit.isPending} onClick={() => submit.mutate()}>{submit.isPending ? "Scoring…" : respondent === "parent" ? "See the results" : "See my results"}</Button>
        ) : (
          <Button disabled={!value} onClick={() => setStep(step + 1)}>Next</Button>
        )}
      </div>
    </div>
  );
}

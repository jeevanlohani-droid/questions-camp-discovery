import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { compassStudentQuery, DIMENSIONS, SCALE, type DimensionKey } from "@/lib/compass";

const ITEMS = DIMENSIONS.flatMap((d) => d.questions.map((q, i) => ({ dim: d, q, i })));

export const Route = createFileRoute("/_authenticated/compass/take")({
  validateSearch: (s: Record<string, unknown>): { student: string } => ({ student: typeof s["student"] === "string" ? s["student"] : "" }),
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
  errorComponent: () => <p className="p-10" role="alert">Could not load the Compass. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">Child not found.</p>,
  component: Take,
});

function Take() {
  const { student } = Route.useSearch();
  if (!student) return <div className="p-10"><p>Choose a child first.</p><Button asChild className="mt-4"><Link to="/compass">Back to Compass</Link></Button></div>;
  return <Questionnaire studentId={student} />;
}

function Questionnaire({ studentId }: { studentId: string }) {
  const { data } = useSuspenseQuery(compassStudentQuery(studentId));
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<(number | undefined)[]>(() => ITEMS.map(() => undefined));
  const nav = useNavigate();
  const qc = useQueryClient();
  const submit = useMutation({
    mutationFn: async () => {
      const payload = {} as Record<DimensionKey, number[]>;
      ITEMS.forEach((it, idx) => { (payload[it.dim.key] ??= []).push(answers[idx] ?? 0); });
      const r = await supabase.rpc("submit_compass", { _student_id: studentId, _answers: payload });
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
  if (!data.student) return <p className="p-10">This child isn't on your account.</p>;
  const item = ITEMS[step]!;
  const value = answers[step];
  const last = step === ITEMS.length - 1;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">Curiosity Compass · {data.student.name}</p>
      <Progress className="mt-3" value={((step + (value ? 1 : 0)) / ITEMS.length) * 100} aria-label="Questionnaire progress" />
      <p className="mt-2 text-sm text-muted-foreground">Question {step + 1} of {ITEMS.length} · {item.dim.name}</p>
      <h1 className="mt-6 font-display text-3xl font-semibold" data-testid="compass-question">{item.q}</h1>
      <div className="mt-6 grid gap-2 sm:grid-cols-5" role="radiogroup" aria-label="How often?">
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
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        {last ? (
          <Button disabled={answers.some((a) => !a) || submit.isPending} onClick={() => submit.mutate()}>{submit.isPending ? "Scoring…" : "See my results"}</Button>
        ) : (
          <Button disabled={!value} onClick={() => setStep(step + 1)}>Next</Button>
        )}
      </div>
    </div>
  );
}

import { CompassSummary } from "@/components/compass-summary";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { computeJourney, journeySummary, ladderQuery, TOTAL_COURSES } from "@/lib/program";
import { studentJourneyQuery } from "@/lib/role-data";
import { downloadCertificate } from "@/lib/certificate";
export function StudentJourney({ id, readOnly = false }: { id: string; readOnly?: boolean }) {
  const { data: ladder } = useSuspenseQuery(ladderQuery);
  const { data } = useSuspenseQuery(studentJourneyQuery(id));
  if (!data.student)
    return (
      <p className="py-10" role="alert">
        This journey is not available to your account.
      </p>
    );
  const j = computeJourney(ladder.levels, ladder.courses, new Set(data.completed));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-muted-foreground">
        {data.student.name}
        {readOnly ? " · Read-only journey" : ""}
      </p>
      <h1 className="mt-1 text-4xl font-semibold">
        {readOnly ? `${data.student.name}'s Curiosity Journey` : "My Curiosity Journey"}
      </h1>
      <div className="my-6">
        <p className="font-medium" data-testid="journey-summary">
          {journeySummary(j.totalDone, j.current, j.totalCourses)}
        </p>
        <Progress
          className="mt-3"
          value={(j.totalDone / Math.max(j.totalCourses, 1)) * 100}
          aria-label="Overall progress"
        />
      </div>
      <div className="mb-6"><CompassSummary studentId={id} canTake={!readOnly} enrolledOnly={!readOnly} /></div>
      <div className={readOnly ? "grid gap-5 md:grid-cols-2" : "grid gap-3"}>
        {j.progress.map((p) => (
          <section
            key={p.level.number}
            className={`level-${p.level.number} rounded-lg border border-border border-l-4 bg-card p-5 ${p.status === "locked" ? "opacity-60" : ""}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className={`level-badge level-tone-${p.level.number}`}>L{p.level.number}</p>
                <h2 className="text-2xl font-semibold">{p.level.name}</h2>
              </div>
              <span className="text-sm font-medium">
                {p.status === "completed"
                  ? "Completed"
                  : p.status === "locked"
                    ? "Locked"
                    : "In progress"}
              </span>
            </div>
            <ol className={readOnly ? "mt-4 space-y-2" : "mt-4 flex flex-wrap gap-2"}>
              {p.courses.map((c) => (
                <li key={c.id} className={readOnly ? "flex items-center gap-3 rounded-md bg-muted p-3" : "flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-2 text-sm"}>
                  {c.done ? (
                    <CheckCircle2 className="size-5 shrink-0 text-primary" />
                  ) : p.status === "locked" ? (
                    <Lock className="size-5 shrink-0" />
                  ) : (
                    <Circle className="size-5 shrink-0" />
                  )}
                  <span>{c.title}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-muted-foreground">{p.doneCount} of 3 courses</p>
            {p.status === "completed" && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() =>
                  downloadCertificate({
                    studentName: data.student?.name ?? "Learner",
                    levelNumber: p.level.number,
                    levelName: p.level.name,
                    color: p.level.color,
                    courses: p.courses.map((c) => c.title),
                    ...(!readOnly?{evidence:data.evidence.filter((e)=>p.courses.some((c)=>c.id===e.lesson?.course_id)).map((e)=>`${e.lesson?.worksheet_label}: Claim vs proof — ${e.claim_proof}; Checkable claim — ${e.checkable_claim}; Evidence — ${e.evidence}. Reviewed ${new Date(e.reviewed_at).toLocaleDateString()}.`)}:{}),
                  }).catch(() => toast.error("Could not download certificate"))
                }
              >
                <Download className="size-4" />
                Certificate of Curiosity
              </Button>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

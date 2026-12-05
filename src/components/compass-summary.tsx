import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { asRespondent, compassStudentQuery, fmtScore, strengthAndGrowth, VERSION_LABEL } from "@/lib/compass";

/** Latest Compass for a child; `enrolledOnly` hides it for standalone results (Journey/teacher surfaces). */
export function CompassSummary({ studentId, canTake = false, enrolledOnly = false }: { studentId: string; canTake?: boolean; enrolledOnly?: boolean }) {
  const { data } = useQuery(compassStudentQuery(studentId));
  if (!data?.student) return null;
  if (enrolledOnly && !data.enrolled) return null;
  const latestOf = (v: "student" | "parent") => [...data.results].reverse().find((r) => asRespondent(r.respondent) === v);
  const latest = latestOf("student");
  const parent = latestOf("parent");
  if (!latest && !parent && !(canTake && data.enrolled)) return null;
  return (
    <section className="rounded-lg border border-border bg-card p-5" data-testid="compass-summary">
      <h3 className="flex items-center gap-2 font-semibold"><Compass className="size-5 text-primary" />Curiosity Compass</h3>
      {latest || parent ? (
        <ul className="mt-1 space-y-0.5 text-sm">
          {[latest, parent].map((r) => r && (
            <li key={r.id}><span className="font-medium">{VERSION_LABEL[asRespondent(r.respondent)]}:</span> Overall {fmtScore(r.overall_score)} / 4 · {r.band} · most often: {strengthAndGrowth(r).strongest.name}</li>
          ))}
          {latest && parent && <li className="text-muted-foreground">Open a report to compare self-report and parent-observed side by side.</li>}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">Discover your curiosity habits in 28 quick questions.</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {[latest, parent].map((r) => r && <Button key={r.id} asChild size="sm" variant="outline"><Link to="/compass/$resultId" params={{ resultId: r.id }}>{asRespondent(r.respondent) === "parent" ? "View parent report" : "View Compass report"}</Link></Button>)}
        {canTake && data.enrolled && <Button asChild size="sm"><Link to="/compass/take" search={{ student: studentId }}>{latest ? "Re-take your Curiosity Compass" : "Take your Curiosity Compass"}</Link></Button>}
      </div>
    </section>
  );
}

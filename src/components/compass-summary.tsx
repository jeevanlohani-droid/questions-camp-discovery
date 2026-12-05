import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compassStudentQuery, fmtScore, strengthAndGrowth } from "@/lib/compass";

/** Latest Compass for a child; `enrolledOnly` hides it for standalone results (Journey/teacher surfaces). */
export function CompassSummary({ studentId, canTake = false, enrolledOnly = false }: { studentId: string; canTake?: boolean; enrolledOnly?: boolean }) {
  const { data } = useQuery(compassStudentQuery(studentId));
  if (!data?.student) return null;
  if (enrolledOnly && !data.enrolled) return null;
  const latest = data.results[data.results.length - 1];
  if (!latest && !(canTake && data.enrolled)) return null;
  return (
    <section className="rounded-lg border border-border bg-card p-5" data-testid="compass-summary">
      <h3 className="flex items-center gap-2 font-semibold"><Compass className="size-5 text-primary" />Curiosity Compass</h3>
      {latest ? (
        <p className="mt-1 text-sm">Overall {fmtScore(latest.overall_score)} / 4 · {latest.band} · strongest: {strengthAndGrowth(latest).strongest.name}</p>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">Discover your curiosity habits in 28 quick questions.</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {latest && <Button asChild size="sm" variant="outline"><Link to="/compass/$resultId" params={{ resultId: latest.id }}>View Compass report</Link></Button>}
        {canTake && data.enrolled && <Button asChild size="sm"><Link to="/compass/take" search={{ student: studentId }}>{latest ? "Re-take your Curiosity Compass" : "Take your Curiosity Compass"}</Link></Button>}
      </div>
    </section>
  );
}

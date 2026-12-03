import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { computeJourney, journeySummary, ladderQuery, TOTAL_COURSES, type LevelStatus } from "@/lib/program";
import { myProfileQuery } from "@/lib/marketplace";
import { downloadCertificate } from "@/lib/certificate";

export const Route = createFileRoute("/_authenticated/journey")({
  head: () => ({
    meta: [
      { title: "My Curiosity Journey — QuestionsCamp" },
      { name: "description", content: "Track your progress through the 15-course QuestionsCamp ladder." },
      { property: "og:title", content: "My Curiosity Journey — QuestionsCamp" },
      { property: "og:description", content: "Track your progress through the 15-course ladder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Journey,
});

const statusLabel: Record<LevelStatus, string> = { completed: "Completed", in_progress: "In progress", locked: "Locked" };

function Journey() {
  const { user } = Route.useRouteContext();
  const ladder = useQuery(ladderQuery);
  const { data: profile } = useQuery(myProfileQuery(user.id));
  const completions = useQuery({
    queryKey: ["completions", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("course_completions").select("course_id").eq("student_id", user.id);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.course_id));
    },
  });
  if (!ladder.data || !completions.data) return <p className="p-10 text-center text-muted-foreground">Loading your journey…</p>;
  const { progress, totalDone, current } = computeJourney(ladder.data.levels, ladder.data.courses, completions.data);
  const name = profile?.display_name || "Curious Learner";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-4xl font-semibold">My Curiosity Journey</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5">
        <p className="font-medium" data-testid="journey-summary">{journeySummary(totalDone, current)}</p>
        <Progress value={(totalDone / TOTAL_COURSES) * 100} className="mt-3 h-3" aria-label="Overall progress" />
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {progress.map(({ level, courses, doneCount, status }) => (
          <section key={level.number} className={`rounded-xl border border-border bg-card p-5 ${status === "locked" ? "opacity-60" : ""}`} style={{ borderLeft: `6px solid ${level.color}` }}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium" style={{ color: level.color }}>Level {level.number}</p>
                <h2 className="truncate text-2xl font-semibold">{level.name}</h2>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-primary-foreground" style={{ backgroundColor: status === "locked" ? "var(--muted-foreground)" : level.color }}>
                {status === "locked" && <Lock className="h-3 w-3" aria-hidden />}{statusLabel[status]}
              </span>
            </div>
            <ol className="mt-4 space-y-2">
              {courses.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2">
                  {c.done ? <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: level.color }} aria-label="Completed" /> : status === "locked" ? <Lock className="h-5 w-5 shrink-0 text-muted-foreground" aria-label="Locked" /> : <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-label="Not yet completed" />}
                  <span className="min-w-0 truncate">{c.title}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-muted-foreground">{doneCount} of {courses.length} courses</p>
            {status === "completed" && (
              <Button
                variant="outline" size="sm" className="mt-3"
                onClick={() => downloadCertificate({ studentName: name, levelNumber: level.number, levelName: level.name, color: level.color, courses: courses.map((c) => c.title) }).catch(() => toast.error("Couldn't create the certificate"))}
              >
                <Download className="h-4 w-4" aria-hidden />Certificate of Curiosity
              </Button>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

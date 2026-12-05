import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compassHomeQuery, fmtScore, VERSION_LABEL } from "@/lib/compass";

export const Route = createFileRoute("/_authenticated/compass/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(compassHomeQuery(context.user.id)),
  head: () => ({
    meta: [
      { title: "Curiosity Compass — QuestionsCamp" },
      { name: "description", content: "Take the Curiosity Compass and view saved curiosity profiles." },
      { property: "og:title", content: "Curiosity Compass — QuestionsCamp" },
      { property: "og:description", content: "Curiosity profiles across seven dimensions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <p className="p-10" role="alert">Could not load the Compass. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
  component: CompassHome,
});

function CompassHome() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(compassHomeQuery(user.id));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="flex items-center gap-3 font-display text-4xl font-semibold"><Compass className="size-8 text-primary" />Curiosity Compass</h1>
      <p className="mt-2 text-muted-foreground">28 quick questions, one per screen. About 5 minutes.</p>
      {data.credits.student > 0 && <p className="mt-4 rounded-md bg-muted p-3 text-sm">You have {data.credits.student} Curiosity Compass {data.credits.student === 1 ? "assessment" : "assessments"} ready to use (each includes a student self-report and a parent version).</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {data.students.map((s) => {
          const enrolled = data.enrolled.has(s.id);
          const versions = (["student", "parent"] as const).filter((v) => v === "student" || s.parent_id === user.id);
          return (
            <article key={s.id} className="rounded-lg border border-border bg-card p-5" data-testid="compass-child">
              <h2 className="text-2xl font-semibold">{s.name}</h2>
              <p className="text-sm text-muted-foreground">{enrolled ? "Enrolled · full profile" : "Not enrolled · report only"}</p>
              {versions.map((v) => {
                const latest = data.results.find((r) => r.student_record_id === s.id && r.respondent === v);
                const canTake = (enrolled || data.credits[v] > 0) && (!latest || enrolled);
                return (
                  <div key={v} className="mt-4 rounded-md bg-muted p-3" data-testid={`compass-version-${v}`}>
                    <p className="text-sm font-semibold">{VERSION_LABEL[v]}</p>
                    {latest ? <p className="text-sm">Latest: Overall {fmtScore(latest.overall_score)} / 4 · {latest.band}</p> : <p className="text-sm text-muted-foreground">Not taken yet</p>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {latest && <Button asChild size="sm" variant="outline"><Link to="/compass/$resultId" params={{ resultId: latest.id }}>View report</Link></Button>}
                      {canTake && <Button asChild size="sm"><Link to="/compass/take" search={{ student: s.id, version: v }}>{latest ? "Re-take" : v === "parent" ? "Take parent version" : "Take the Compass"}</Link></Button>}
                    </div>
                  </div>
                );
              })}
            </article>
          );
        })}
      </div>
      {!data.students.length && <p className="mt-6">Add a child on your dashboard first.</p>}
      {data.credits.student <= 0 && <p className="mt-6 text-sm text-muted-foreground">Not enrolled yet? The Curiosity Compass is $25 on its own — <Link to="/listings" className="text-primary underline">buy it on Browse</Link>.</p>}
    </div>
  );
}

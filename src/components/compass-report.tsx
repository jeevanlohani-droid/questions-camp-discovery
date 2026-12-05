import { Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { ladderQuery } from "@/lib/program";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Lock, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { davinciChat } from "@/lib/compass.functions";
import { bandFor, fmtScore, readScores, strengthAndGrowth, type CompassResult } from "@/lib/compass";

type Props = { studentId: string; name: string; result: CompassResult; history: CompassResult[]; enrolled: boolean; canRetake: boolean };

export function CompassReport({ studentId, name, result, history, enrolled, canRetake }: Props) {
  const { strongest, growth } = strengthAndGrowth(result);
  const baseline = enrolled && history.length > 1 && history[0]?.id !== result.id ? history[0] : undefined;
  const scores = readScores(result);
  const base = baseline ? readScores(baseline) : null;
  const chart = scores.map((d, i) => ({ dim: d.name, latest: d.value, ...(base && { baseline: base[i]?.value ?? 0 }) }));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">Curiosity Compass — Report</p>
      <h1 className="mt-1 font-display text-4xl font-semibold">{name}'s Curiosity Profile</h1>
      <p className="mt-1 text-sm text-muted-foreground">Taken {new Date(result.created_at).toLocaleDateString()}</p>

      <section className="mt-6 rounded-xl bg-hero p-6 text-hero-foreground">
        <p className="text-sm opacity-80">Overall Curiosity Profile</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="font-display text-4xl font-semibold" data-testid="compass-overall">{fmtScore(result.overall_score)} <span className="text-lg font-normal opacity-80">/ 4.00 overall</span></span>
          <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground" data-testid="compass-band">{result.band}</span>
        </div>
        <p className="mt-4 max-w-2xl">
          Right now, {name}'s curiosity shows up most often through <strong>{strongest.name}</strong> ({fmtScore(strongest.value)}). A great place to grow next is{" "}
          <strong>{growth.name}</strong> ({fmtScore(growth.value)}) — a habit that develops quickly with the right practice. This is a snapshot of how often these habits show up today: the goal is growth, not ranking.
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-2xl font-semibold">Curiosity Map</h2>
        <p className="text-sm text-muted-foreground">Each spoke shows how often that behaviour shows up, from 1 (Rarely) to 4 (Very Often).</p>
        <div className="mt-4 h-[380px]" aria-label="Curiosity Map radar chart">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chart} outerRadius="72%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="dim" tick={{ fill: "var(--foreground)", fontSize: 12 }} />
              <PolarRadiusAxis domain={[1, 4]} tick={false} axisLine={false} />
              {base && <Radar name="Baseline" dataKey="baseline" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} isAnimationActive={false} />}
              <Radar name={base ? "Latest" : "Profile"} dataKey="latest" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.35} isAnimationActive={false} />
              {base && <Legend />}
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {scores.map((d, i) => (
            <li key={d.key} className="flex justify-between rounded-md bg-muted px-3 py-2 text-sm">
              <span>{d.name}</span>
              <span className="font-semibold">
                <span className="mr-2 rounded-full bg-card px-2 py-0.5 text-xs font-medium text-primary" data-testid="dimension-band">{bandFor(d.value)}</span>
                {fmtScore(d.value)}{base && <span className="ml-2 text-primary">{d.value - (base[i]?.value ?? 0) >= 0 ? "+" : ""}{(d.value - (base[i]?.value ?? 0)).toFixed(2)}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {enrolled ? (
        <>
          <RetakeTracker history={history} />
          <DaVinci studentId={studentId} />
          {canRetake && (
            <Button asChild className="mt-6"><Link to="/compass/take" search={{ student: studentId }}><RefreshCw className="size-4" />Re-take the Compass</Link></Button>
          )}
        </>
      ) : (
        <ConversionPlugs growthName={growth.name} courseSlug={growth.courseSlug} />
      )}
    </div>
  );
}

function RetakeTracker({ history }: { history: CompassResult[] }) {
  const first = history[0];
  const last = history[history.length - 1];
  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-6" data-testid="retake-tracker">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><TrendingUp className="size-5 text-primary" />Retake tracking</h2>
      {first && last && history.length > 1 ? (
        <p className="mt-2">Baseline {fmtScore(first.overall_score)} · {first.band} ({new Date(first.created_at).toLocaleDateString()}) → latest {fmtScore(last.overall_score)} · {last.band} ({new Date(last.created_at).toLocaleDateString()}) · {history.length} takes</p>
      ) : (
        <p className="mt-2 text-muted-foreground">This is the baseline. Re-take after a few weeks of classes to see curiosity grow.</p>
      )}
      <ol className="mt-3 space-y-1 text-sm">
        {history.map((h, i) => (
          <li key={h.id}>
            <Link to="/compass/$resultId" params={{ resultId: h.id }} className="text-primary underline">
              {i === 0 ? "Baseline" : `Take ${i + 1}`} · {new Date(h.created_at).toLocaleDateString()} · {fmtScore(h.overall_score)} · {h.band}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DaVinci({ studentId }: { studentId: string }) {
  const ask = useServerFn(davinciChat);
  const [q, setQ] = useState("");
  const m = useMutation({ mutationFn: (question: string) => ask({ data: { studentId, question } }) });
  const res = m.data;
  return (
    <section className="mt-6 rounded-xl border-2 border-primary bg-card p-6" data-testid="davinci-panel">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><Sparkles className="size-5 text-primary" />Ask DaVinci</h2>
      <p className="text-sm text-muted-foreground">Your curiosity guide, grounded on this profile.</p>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); m.mutate(q); }}>
        <Textarea value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="e.g. What does my Perspective Taking score mean? What should we try this week?" aria-label="Question for DaVinci" />
        <Button type="submit" disabled={m.isPending}>{m.isPending ? "DaVinci is thinking…" : q ? "Ask" : "Explain my results"}</Button>
      </form>
      {res && ("answer" in res ? <p className="mt-4 whitespace-pre-line rounded-md bg-muted p-4" data-testid="davinci-answer">{res.answer}</p> : <p className="mt-4 text-destructive" role="alert">{res.error}</p>)}
      {m.isError && <p className="mt-4 text-destructive" role="alert">DaVinci couldn't answer right now.</p>}
    </section>
  );
}

function ConversionPlugs({ growthName, courseSlug }: { growthName: string; courseSlug: string }) {
  const ladder = useSuspenseQuery(ladderQuery);
  const title = ladder.data.courses.find((c) => c.slug === courseSlug)?.title ?? "Our matching course";
  return (
    <div className="mt-6 grid gap-5 md:grid-cols-2" data-testid="conversion-plugs">
      <section className="rounded-xl bg-hero p-6 text-hero-foreground md:col-span-2">
        <h2 className="font-display text-2xl font-semibold">Your biggest growth area is {growthName}</h2>
        <p className="mt-2"><strong>{title}</strong> is built to grow exactly that — through hands-on questions, projects and guided reflection.</p>
        <Button asChild className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/listings">Enrol in {title}</Link></Button>
      </section>
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-xl font-semibold">What you'd unlock by enrolling</h2>
        <ul className="mt-3 space-y-2">
          {["DaVinci, your AI curiosity guide", "A personalized Curiosity Journey", "Retake tracking: baseline → latest"].map((t) => (
            <li key={t} className="flex items-center gap-2 rounded-md bg-muted p-3 text-muted-foreground"><Lock className="size-4 shrink-0" />{t}</li>
          ))}
        </ul>
      </section>
      <section className="rounded-xl border border-dashed border-primary bg-card p-6">
        <h2 className="font-display text-xl font-semibold">This is a snapshot</h2>
        <p className="mt-2 text-muted-foreground">Enrolled kids re-take the Compass and watch their curiosity grow, level by level.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/listings">See courses</Link></Button>
      </section>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ladderQuery } from "@/lib/program";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Lock, Sparkles, TrendingUp } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CompassRetakeControl } from "./compass-retake-control";
import type { CompassAccess } from "@/lib/compass-retakes";
import { davinciChat } from "@/lib/compass.functions";
import { canUseDaVinci } from "@/lib/davinci-access";
import { consentQuery, hasConsent } from "@/lib/learning-governance";
import { asRespondent, bandFor, fmtScore, GUIDANCE, readScores, strengthAndGrowth, strengthsAndGrowth, VERSION_LABEL, type CompassResult } from "@/lib/compass";

import { CompassAbout, CuriosityRadar, DimensionBreakdown, OverallProfile } from "./compass-report-visuals";
import { ParentChildPicker, ParentProfile, TeacherClassReport } from "./compass-audience-reports";
import { reportNormsQuery } from "@/lib/compass-reports";
import { TEMPLATE_DIMENSIONS } from "@/lib/compass-template";
import { DIMENSION_TONE } from "@/lib/compass-reports";
import { compassRecommendations } from "@/lib/compass-recommendations";
import { courseSessionsQuery } from "@/lib/course-catalogue";
import { studentJourneyQuery } from "@/lib/role-data";
import { ProgramCourseCard } from "@/components/program-course-card";

export type Audience = "student" | "parent" | "teacher";

type Props = { studentId: string; name: string; result: CompassResult; history: CompassResult[]; enrolled: boolean; canRetake: boolean; audience: Audience; other?: CompassResult | undefined; access?: CompassAccess | undefined; viewerId: string };

export function CompassReport({ studentId, name, result, history: all, enrolled, canRetake, audience, other, access, viewerId }: Props) {
  const norms = useQuery(reportNormsQuery([result.id, ...(other ? [other.id] : [])]));
  const respondent = asRespondent(result.respondent);
  const history = all.filter((h) => asRespondent(h.respondent) === respondent);
  const { growth } = strengthAndGrowth(result);
  const baseline = enrolled && history.length > 1 && history[0]?.id !== result.id ? history[0] : undefined;
  return (
    <div className="compass-report-page"><div className="compass-report-inner">
      <CompassAbout audience={audience} />
      <div className="my-6">
        <h1>{audience === "teacher" ? "Class Curiosity Profiles" : `${name}'s Curiosity Profile`}</h1>
        <p className="compass-subtitle mt-1">{audience === "teacher" ? 'Click "View" to open any student’s full detailed report. Percentiles require 3+ respondents.' : `Completed ${new Date(result.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}</p>
        <p className="mt-2 text-xs font-semibold text-primary" data-testid="compass-version">{VERSION_LABEL[respondent]}</p>
      </div>
      {audience === "parent" && <ParentChildPicker viewerId={viewerId} studentId={studentId} respondent={respondent} />}
      {audience === "parent" ? <ParentProfile name={name} result={result} norms={norms.data?.[result.id]} /> : audience === "teacher" ? <TeacherClassReport userId={viewerId} studentId={studentId} result={result} norms={norms.data ?? {}} /> : <>
        <OverallProfile result={result} norms={norms.data?.[result.id]} />
        <section className="compass-card mt-5 p-6"><h2>Curiosity Map</h2><p className="compass-subtitle mt-1">Each spoke shows how often you demonstrate that curiosity behaviour (1–4).</p><CuriosityRadar result={result} baseline={baseline} /></section>
      </>}
      <DimensionBreakdown result={result} norms={norms.data?.[result.id]} audience={audience} />
      {audience === "student" && <section className="compass-card compass-recommendations mt-5 p-6"><h2>Recommended areas to work on</h2><p className="compass-subtitle mb-4">Based on your responses, these dimensions offer the best growth opportunities.</p>{strengthsAndGrowth(result).growth.map((d) => <div key={d.key} className={`mb-4 flex gap-3 ${DIMENSION_TONE[d.key]}`}><span className="compass-dot" /><div><h3 className="font-sans text-base font-bold">{d.name}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{TEMPLATE_DIMENSIONS[d.key].studentTip}</p><p className="mt-2 text-xs text-muted-foreground">Per-dimension practice tip · provisional — pending finalization</p></div></div>)}</section>}
      <p className="mt-4 text-center text-xs text-muted-foreground">Percentiles use actual respondents, with separate student and parent norms (requires 3+). The goal is growth, not ranking.</p>
      <Feedback audience={audience} result={result} />
      {other && audience !== "student" && <SelfVsParent name={name} a={respondent === "student" ? result : other} b={respondent === "student" ? other : result} />}

      {enrolled ? (
        <>
          <RetakeTracker history={history} />
          {canUseDaVinci(enrolled, audience === "student", respondent) && <DaVinci studentId={studentId} respondent={respondent} />}
        </>
      ) : (
        <ConversionPlugs studentId={studentId} name={name} growthName={growth.name} courseSlug={growth.courseSlug} />
      )}
      {canRetake && <div className="mt-6"><CompassRetakeControl studentId={studentId} respondent={respondent} access={access} /></div>}
    </div></div>
  );
}

function RetakeTracker({ history }: { history: CompassResult[] }) {
  const first = history[0];
  const last = history[history.length - 1];
  return (
    <section className="mt-6 compass-card p-6" data-testid="retake-tracker">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><TrendingUp className="size-5 text-primary" />Retake tracking</h2>
      {first && last && history.length > 1 ? (
        <p className="mt-2">Baseline {fmtScore(first.overall_score)} · {first.band} ({new Date(first.created_at).toLocaleDateString()}) → latest {fmtScore(last.overall_score)} · {last.band} ({new Date(last.created_at).toLocaleDateString()}) · {history.length} takes</p>
      ) : (
        <p className="mt-2 text-muted-foreground">This is the baseline. Free retakes open every three months to see curiosity grow.</p>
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

function DaVinci({ studentId, respondent }: { studentId: string; respondent: "student" | "parent" }) {
  const ask = useServerFn(davinciChat);
  const consent = useQuery(consentQuery(studentId));
  const [q, setQ] = useState("");
  const m = useMutation({ mutationFn: (question: string) => ask({ data: { studentId, question, respondent } }) });
  const res = m.data;
  if (!hasConsent(consent.data ?? [], "ai_personalization")) return <section className="mt-6 compass-card p-6"><h2>DaVinci is locked</h2><p className="mt-2 text-sm text-muted-foreground">Your parent can grant separate AI-personalization consent in family settings.</p></section>;
  return (
    <section className="mt-6 compass-card border-2 border-primary p-6" data-testid="davinci-panel">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold"><Sparkles className="size-5 text-primary" />Ask DaVinci</h2>
      <p className="text-sm text-muted-foreground">Your curiosity guide, grounded on this profile.</p>
      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); m.mutate(q); }}>
        <Textarea value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="e.g. What does the Perspective Curiosity score mean? What should we try this week?" aria-label="Question for DaVinci" />
        <Button type="submit" disabled={m.isPending}>{m.isPending ? "DaVinci is thinking…" : q ? "Ask" : "Explain my results"}</Button>
      </form>
      {res && ("answer" in res ? <p className="mt-4 whitespace-pre-line rounded-md bg-muted p-4" data-testid="davinci-answer">{res.answer}</p> : <p className="mt-4 text-destructive" role="alert">{res.error}</p>)}
      {m.isError && <p className="mt-4 text-destructive" role="alert">DaVinci couldn't answer right now.</p>}
    </section>
  );
}

function ConversionPlugs({ studentId, name, growthName, courseSlug }: { studentId: string; name: string; growthName: string; courseSlug: string }) {
  const ladder = useSuspenseQuery(ladderQuery);
  const { data: sessions } = useSuspenseQuery(courseSessionsQuery);
  const { data: journey } = useSuspenseQuery(studentJourneyQuery(studentId));
  const recommendations = compassRecommendations(ladder.data.levels, ladder.data.courses, new Set(journey.completed), courseSlug, new Set(sessions.map((s) => s.course_id)));
  return (
    <div className="mt-6 grid gap-5 md:grid-cols-2" data-testid="conversion-plugs">
      <section className="md:col-span-2" data-testid="compass-course-recommendations">
        <h2 className="font-display text-2xl font-semibold">Help {name} grow their curiosity</h2>
        <p className="mt-2 text-sm text-muted-foreground">{growthName} is a growth opportunity in this snapshot. Explore a course that supports it, alongside the next step on {name}'s journey.</p>
        <div className="mt-5 grid items-stretch gap-5 sm:grid-cols-2">{recommendations.map((r) => <div key={r.course.id} className="flex flex-col gap-2" data-testid="compass-recommended-course"><p className="text-xs font-semibold text-primary">{r.kind === "growth" ? "Matched to the growth area" : "Next step on the ladder"}</p><ProgramCourseCard course={r.course} sessions={sessions.filter((s) => s.course_id === r.course.id)} recommendation={{ childName: name, studentId, prerequisiteLevel: r.prerequisiteLevel, copy: r.kind === "growth" ? `Help ${name} grow their curiosity — ${r.course.title} is built to support ${growthName}, through practice and exploration.` : `${r.course.title} is a welcoming next step for ${name}, building curiosity one course at a time.` }} /></div>)}</div>
      </section>
      <section className="compass-card p-6">
        <h2 className="font-display text-xl font-semibold">What you'd unlock by enrolling</h2>
        <ul className="mt-3 space-y-2">
          {["DaVinci for enrolled students", "A personalized Curiosity Journey", "Retake tracking: baseline → latest"].map((t) => (
            <li key={t} className="flex items-center gap-2 rounded-md bg-muted p-3 text-muted-foreground"><Lock className="size-4 shrink-0" />{t}</li>
          ))}
        </ul>
      </section>
      <section className="rounded-xl border border-dashed border-primary bg-card p-6">
        <h2 className="font-display text-xl font-semibold">This is a snapshot</h2>
        <p className="mt-2 text-muted-foreground">Enrolled kids re-take the Compass and watch their curiosity grow, level by level.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/">See courses</Link></Button>
      </section>
    </div>
  );
}

function Feedback({ audience, result }: { audience: Audience; result: CompassResult }) {
  const { strengths, growth } = strengthsAndGrowth(result);
  const list = (xs: typeof strengths) => xs.map((d) => d.name).join(" and ");
  const box = "mt-6 compass-card p-6";
  if (audience === "student")
    return (
      <section className={box} data-testid="feedback-student">
        <h2 className="font-display text-2xl font-semibold">Your curiosity feedback</h2>
        <p className="mt-2">You are especially strong at: <strong>{list(strengths)}</strong></p>
        <p className="mt-2">You can continue growing in: <strong>{list(growth)}</strong></p>
        <p className="mt-2">Remember: curiosity grows through practice and exploration.</p>
      </section>
    );
  if (audience === "parent")
    return (
      <section className={box} data-testid="feedback-parent">
        <h2 className="font-display text-2xl font-semibold">For parents</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div><h3 className="font-semibold text-primary">Strengths</h3><ul className="mt-1 list-disc pl-5 text-sm">{strengths.map((d) => <li key={d.key}>{d.name} ({fmtScore(d.value)} · {bandFor(d.value)})</li>)}</ul></div>
          <div><h3 className="font-semibold text-primary">Areas to develop</h3><ul className="mt-1 list-disc pl-5 text-sm">{growth.map((d) => <li key={d.key}>{d.name} ({fmtScore(d.value)} · {bandFor(d.value)})</li>)}</ul></div>
          <div><h3 className="font-semibold text-primary">How to support at home</h3><ul className="mt-1 list-disc pl-5 text-sm">
            <li>Encourage questions</li>
            <li>Discuss ideas at home</li>
            <li>Support exploring new interests</li>
          </ul><p className="mt-3 text-sm font-medium text-muted-foreground">Per-dimension parent tips (provisional — pending finalization)</p>
          <ul className="mt-1 list-disc pl-5 text-sm">{growth.map((d) => <li key={d.key}>{GUIDANCE[d.key].home}</li>)}</ul></div>
        </div>
      </section>
    );
  return (
    <section className={box} data-testid="feedback-teacher">
      <h2 className="font-display text-2xl font-semibold">Instructor report</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <div><h3 className="font-semibold text-primary">Strengths</h3><ul className="mt-1 list-disc pl-5 text-sm">{strengths.map((d) => <li key={d.key}>{d.name} ({fmtScore(d.value)} · {bandFor(d.value)})</li>)}</ul></div>
        <div><h3 className="font-semibold text-primary">Growth Areas</h3><ul className="mt-1 list-disc pl-5 text-sm">{growth.map((d) => <li key={d.key}>{d.name} ({fmtScore(d.value)} · {bandFor(d.value)})</li>)}</ul></div>
        <div><h3 className="font-semibold text-primary">Instructor Strategies</h3><ul className="mt-1 list-disc pl-5 text-sm">
          <li>Encourage productive struggle</li>
          <li>Guide students to explore multiple information sources</li>
          <li>Promote question-driven discussions</li>
        </ul><p className="mt-3 text-sm font-medium text-muted-foreground">Per-dimension strategies (provisional — pending finalization)</p>
        <ul className="mt-1 list-disc pl-5 text-sm">{growth.map((d) => <li key={d.key}>{GUIDANCE[d.key].strategy}</li>)}</ul></div>
      </div>
    </section>
  );
}

/** Self-report vs parent-observed, latest of each. */
function SelfVsParent({ name, a, b }: { name: string; a: CompassResult; b: CompassResult }) {
  const self = readScores(a);
  const par = readScores(b);
  const chart = self.map((d, i) => ({ dim: d.name, self: d.value, parent: par[i]?.value ?? 0 }));
  return (
    <section className="mt-6 compass-card p-6" data-testid="self-vs-parent">
      <h2 className="font-display text-2xl font-semibold">Self-report vs parent-observed</h2>
      <p className="text-sm text-muted-foreground">How {name} sees their curiosity ({new Date(a.created_at).toLocaleDateString()}) alongside what a parent observed ({new Date(b.created_at).toLocaleDateString()}). Differences are normal and a great starting point for conversation.</p>
      <div className="mt-4 h-[340px]" aria-label="Self vs parent radar chart">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chart} outerRadius="70%">
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis dataKey="dim" tick={{ fill: "var(--foreground)", fontSize: 12 }} />
            <PolarRadiusAxis domain={[1, 4]} tick={false} axisLine={false} />
            <Radar name="Student self-report" dataKey="self" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.3} isAnimationActive={false} />
            <Radar name="Parent-observed" dataKey="parent" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.2} isAnimationActive={false} />
            <Legend />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <table className="mt-4 w-full text-sm">
        <thead><tr className="text-left text-muted-foreground"><th className="py-1">Dimension</th><th>Self</th><th>Parent</th></tr></thead>
        <tbody>{chart.map((c) => <tr key={c.dim} className="border-t border-border"><td className="py-1">{c.dim}</td><td>{fmtScore(c.self)} · {bandFor(c.self)}</td><td>{fmtScore(c.parent)} · {bandFor(c.parent)}</td></tr>)}</tbody>
        <tfoot><tr className="border-t border-border font-semibold"><td className="py-1">Overall</td><td>{fmtScore(a.overall_score)} · {a.band}</td><td>{fmtScore(b.overall_score)} · {b.band}</td></tr></tfoot>
      </table>
    </section>
  );
}

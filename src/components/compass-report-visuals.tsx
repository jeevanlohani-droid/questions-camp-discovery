import { useState } from "react";
import { ChevronDown, ChevronUp, Info, Lightbulb } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { asRespondent, bandFor, DIMENSIONS, fmtScore, readScores, SCALE, strengthAndGrowth, strengthsAndGrowth, type CompassResult, type DimensionKey } from "@/lib/compass";
import { canViewItemResponses, DIMENSION_TONE, type ReportNorms } from "@/lib/compass-reports";
import { TEMPLATE_ABOUT, TEMPLATE_DIMENSIONS } from "@/lib/compass-template";

export function PercentileBadge({ value }: { value: number | null | undefined }) {
  return <span className="compass-percentile" data-testid="percentile-badge">{value == null ? "—" : `${value}${ordinal(value)}`} percentile</span>;
}
const ordinal = (n: number) => n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
export function LevelChip({ score }: { score: number }) {
  return <span className={`compass-level-chip compass-band-${bandFor(score).toLowerCase().replace(" ", "-")}`} data-testid="dimension-band">{bandFor(score)}</span>;
}
export function CompassAbout({ audience = "student" }: { audience?: "student" | "parent" | "teacher" }) {
  return <section className="compass-card p-5 sm:p-6" data-testid="compass-about">
    <h2 className="flex items-center gap-2 text-xl font-semibold"><Info className="size-5 text-primary" />About the Curiosity Compass</h2>
    <div className="mt-4 space-y-3.5">
      {TEMPLATE_ABOUT[audience === "parent" ? "parent" : "student"].map((section, i) => <div key={section.label} className={i ? "border-t border-report-border pt-3.5" : ""}><p className="compass-section-label">{section.label}</p><p className="compass-about-text mt-1">{section.text}</p></div>)}
    </div>
  </section>;
}
export function OverallProfile({ result, norms, compact = false }: { result: CompassResult; norms: ReportNorms | undefined; compact?: boolean }) {
  const { strongest, growth } = strengthAndGrowth(result);
  return <section className={`compass-overall ${compact ? "p-5" : "p-5 sm:p-6"}`} data-testid="overall-profile">
    <h2 className="text-xl font-semibold">Overall Curiosity Profile</h2>
    <div className="mt-4 flex flex-wrap items-center gap-3"><span className="text-3xl font-semibold" data-testid="compass-overall">{fmtScore(result.overall_score)}<span className="ml-1 text-sm font-normal text-muted-foreground">/ 4.00</span></span><PercentileBadge value={norms?.overall} /><span data-testid="compass-band"><LevelChip score={result.overall_score ?? 1} /></span></div>
    <p className="mt-4 text-sm leading-relaxed">Strongest in <strong>{strongest.name}</strong>. Primary growth opportunity: <strong>{growth.name}</strong>.</p>
  </section>;
}
const LABEL_LINES: Record<string, string[]> = {
  "Exploration Drive": ["Exploration", "Drive"], "Cognitive Persistence": ["Cognitive", "Persistence"],
  "Comfort with Challenge": ["Comfort with", "Challenge"], "Questioning for Understanding": ["Questioning for", "Understanding"],
  "Perspective Curiosity": ["Perspective", "Curiosity"], "Experiential Curiosity": ["Experiential", "Curiosity"],
  "Information Exploration & Tool Use": ["Information", "Exploration", "& Tool Use"],
};
function RadarLabel({ x, y, payload, textAnchor }: { x?: number; y?: number; payload?: { value?: string }; textAnchor?: "start" | "middle" | "end" }) {
  const lines = LABEL_LINES[payload?.value ?? ""] ?? [payload?.value ?? ""];
  return <text x={x} y={y} textAnchor={textAnchor} fill="var(--foreground)" fontSize={11} fontFamily="var(--font-sans)">{lines.map((line, i) => <tspan key={line} x={x} dy={i ? 14 : -2}>{line}</tspan>)}</text>;
}
export function CuriosityRadar({ result, baseline, small = false }: { result: CompassResult; baseline?: CompassResult | undefined; small?: boolean }) {
  const scores = readScores(result), base = baseline ? readScores(baseline) : null;
  const chart = scores.map((d, i) => ({ dim: d.name, latest: d.value, ...(base && { baseline: base[i]?.value ?? 1 }) }));
  return <div className={small ? "compass-radar-small" : "compass-radar"} aria-label="Curiosity Map radar chart, scale 1 to 4">
    <ResponsiveContainer width="100%" height="100%"><RadarChart data={chart} outerRadius={small ? "37%" : "45%"}>
      <PolarGrid stroke="var(--report-border)" gridType="polygon" />
      <PolarAngleAxis dataKey="dim" tick={<RadarLabel />} tickLine={false} />
      <PolarRadiusAxis domain={[1, 4]} tickCount={4} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} angle={30} />
      {base && <Radar name="Baseline" dataKey="baseline" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.12} isAnimationActive={false} />}
      <Radar name={base ? "Latest" : "Profile"} dataKey="latest" stroke="var(--report-green)" strokeWidth={2} fill="var(--report-green)" fillOpacity={0.15} dot={{ r: small ? 3 : 4, fill: "var(--report-green)" }} isAnimationActive={false} />
      {base && <Legend />}
    </RadarChart></ResponsiveContainer>
  </div>;
}
export function DimensionBreakdown({ result, norms, audience }: { result: CompassResult; norms: ReportNorms | undefined; audience: "student" | "parent" | "teacher" }) {
  const growth = new Set(strengthsAndGrowth(result).growth.map((d) => d.key));
  return <section className="mt-7" data-testid="dimension-breakdown"><h2 className="text-2xl font-semibold">Dimension Breakdown</h2><div className="mt-4 space-y-4">{readScores(result).map((d) => <DimensionCard key={d.key} dim={d.key} result={result} value={d.value} percentile={norms?.dimensions[d.key]} isGrowth={growth.has(d.key)} audience={audience} />)}</div></section>;
}
function DimensionCard({ dim, result, value, percentile, isGrowth, audience }: { dim: DimensionKey; result: CompassResult; value: number; percentile: number | null | undefined; isGrowth: boolean; audience: "student" | "parent" | "teacher" }) {
  const [open, setOpen] = useState(false);
  const d = DIMENSIONS.find((d) => d.key === dim);
  if (!d) return null;
  const respondent = asRespondent(result.respondent);
  const showResponses = canViewItemResponses(audience, respondent);
  const questions = d.questions;
  const raw = showResponses ? (result.answers as Record<string, unknown>)[dim] : undefined;
  const answers = Array.isArray(raw) ? raw : [];
  const text = TEMPLATE_DIMENSIONS[dim];
  const tip = audience === "teacher" ? text.teacherStrategy : audience === "parent" ? text.parentTip : text.studentTip;
  const status = bandFor(value) === "Very Strong" ? "Consistently and actively demonstrates this behaviour across learning contexts." : bandFor(value) === "Strong" ? "Frequently demonstrates this behaviour in learning situations." : bandFor(value) === "Developing" ? "Beginning to demonstrate curiosity behaviours in some contexts — building the habit." : "Curiosity behaviours are just starting to emerge — rich opportunities ahead.";
  return <article className={`compass-card compass-dimension ${DIMENSION_TONE[dim]} p-5`}>
    <h3 className="compass-dimension-name">{d.name}</h3>
    <div className="mt-3 flex items-center gap-3"><Progress className="compass-progress h-2" value={value / 4 * 100} aria-label={`${d.name} score ${fmtScore(value)} of 4`} /><PercentileBadge value={percentile} /></div>
    <div className="my-4 flex items-center gap-3"><LevelChip score={value} /><strong className="text-xs">{fmtScore(value)} / 4</strong></div>
    <p className="compass-section-label">What this measures</p><p className="compass-field-text mt-1">{text.skill}</p>
    <div className="my-3.5 border-t border-report-border" />
    <p className="compass-section-label">Status</p><p className="compass-field-text mt-1">{status}</p>
    {showResponses && <Button variant="ghost" size="sm" className="mt-3 px-0" aria-expanded={open} aria-controls={`responses-${result.id}-${dim}`} onClick={() => setOpen(!open)}>{open ? "Hide responses" : "See your responses"}{open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}</Button>}
    {showResponses && open && <ol id={`responses-${result.id}-${dim}`} className="mt-2 space-y-3 border-t border-report-border pt-4" data-testid="dimension-responses">{questions.map((q, i) => {
      const a = answers[i]; const label = typeof a === "number" ? SCALE[a - 1] : undefined;
      return <li key={q} className="flex flex-col justify-between gap-2 text-sm sm:flex-row"><span className="max-w-xl leading-relaxed">{q}</span><span className="shrink-0 rounded-md border border-report-border bg-card px-2 py-1 text-xs font-semibold text-primary">{label ? `${a} · ${label}` : "—"}</span></li>;
    })}{isGrowth && <li className="compass-tip mt-4 flex gap-3 p-4"><Lightbulb className="size-4 shrink-0" /><div><p className="text-xs font-semibold">Try this · provisional — pending finalization</p><p className="compass-tip-text mt-1">{tip}</p></div></li>}</ol>}
    {!showResponses && isGrowth && <div className="compass-tip mt-4 flex gap-3 p-4"><Lightbulb className="size-4 shrink-0" /><div><p className="text-xs font-semibold">{audience === "teacher" ? "Strategy" : "How you can help"} · provisional — pending finalization</p><p className="compass-tip-text mt-1">{tip}</p></div></div>}
  </article>;
}
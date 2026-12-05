import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Lightbulb, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { asRespondent, compassHomeQuery, DIMENSIONS, fmtScore, readScores, type CompassResult } from "@/lib/compass";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { classProfile, DIMENSION_TONE, teacherCompassQuery, type NormMap, type ReportNorms } from "@/lib/compass-reports";
import { TEMPLATE_DIMENSIONS } from "@/lib/compass-template";
import { CuriosityRadar, LevelChip, OverallProfile, PercentileBadge } from "./compass-report-visuals";

export function ParentChildPicker({ viewerId, studentId, respondent }: { viewerId: string; studentId: string; respondent: "student" | "parent" }) {
  const family = useQuery(compassHomeQuery(viewerId));
  const navigate = useNavigate();
  const children = family.data?.students.filter((child) => child.parent_id === viewerId) ?? [];
  if (children.length < 2) return null;
  return <div className="mb-5 max-w-sm space-y-2">
    <label htmlFor="compass-child-picker" className="text-sm font-semibold">Child</label>
    <Select value={studentId} onValueChange={(id) => {
      const results = family.data?.results.filter((r) => r.student_record_id === id) ?? [];
      const latest = results.find((r) => asRespondent(r.respondent) === respondent) ?? results[0];
      if (latest) void navigate({ to: "/compass/$resultId", params: { resultId: latest.id } });
      else void navigate({ to: "/children/$id", params: { id } });
    }}>
      <SelectTrigger id="compass-child-picker" className="bg-card" aria-label="Choose child"><SelectValue /></SelectTrigger>
      <SelectContent>{children.map((child) => <SelectItem key={child.id} value={child.id}>{child.name}{family.data?.results.some((r) => r.student_record_id === child.id) ? "" : " · No profile yet"}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

export function ParentProfile({ name, result, norms }: { name: string; result: CompassResult; norms: ReportNorms | undefined }) {
  const sorted = [...readScores(result)].sort((a, b) => b.value - a.value);
  const strengths = sorted.slice(0, 3), growth = sorted.slice(-2).reverse();
  return <div className="w-full" data-testid="parent-profile-layout">
    <article className="compass-card space-y-5 p-6">
      <div><h2 className="text-lg font-bold">{name}</h2><p className="compass-subtitle">Profile from {new Date(result.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p></div>
      <OverallProfile result={result} norms={norms} compact />
      <div><h3 className="mt-5 text-xl font-semibold">Curiosity Map</h3><CuriosityRadar result={result} /></div>
      <p className="compass-info-banner">The Curiosity Compass measures seven curiosity-driven learning behaviours that are central to independent thinking and long-term academic growth. Each dimension reflects a developing skill and habit — both can be strengthened with the right learning experiences.</p>
      <div className="border-t border-report-border pt-5"><h3 className="flex items-center gap-2 font-sans text-sm font-bold"><Star className="size-4 text-accent" />Notable strengths</h3>
        {strengths.map((d) => <div key={d.key} className={`compass-strength-row ${DIMENSION_TONE[d.key]}`}><span className="compass-dot" /><div className="min-w-0 flex-1"><div className="mb-2 flex flex-wrap items-center gap-2"><h4 className="text-base font-bold">{d.name}</h4><LevelChip score={d.value} /></div><div className="flex items-center gap-2"><Progress className="compass-progress h-1.5" value={d.value / 4 * 100} /><PercentileBadge value={norms?.dimensions[d.key]} /></div><p className="compass-subtitle mt-2">{TEMPLATE_DIMENSIONS[d.key].parentDesc}</p></div></div>)}
      </div>
      <div className="border-t border-report-border pt-5"><h3 className="mb-4 flex items-center gap-2 font-sans text-sm font-bold"><Lightbulb className="size-4 text-accent" />Recommended areas to work on</h3>
        {growth.map((d) => <article key={d.key} className={`compass-growth-card ${DIMENSION_TONE[d.key]}`}><div className="flex flex-wrap items-center gap-2"><h4 className="font-bold">{d.name}</h4><LevelChip score={d.value} /><PercentileBadge value={norms?.dimensions[d.key]} /></div><p className="compass-subtitle my-3">{TEMPLATE_DIMENSIONS[d.key].skill}</p><div className="border-t border-report-tip-border pt-3"><p className="compass-tip-text font-semibold">How you can help: {TEMPLATE_DIMENSIONS[d.key].parentTip}</p><p className="mt-2 text-xs text-muted-foreground">Per-dimension parent tip · provisional — pending finalization</p></div></article>)}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">These are not weaknesses — they are growth opportunities that QCamp's curriculum actively targets.</p>
      </div>
    </article>
  </div>;
}

export function TeacherClassReport({ userId, studentId, result, norms }: { userId: string; studentId: string; result: CompassResult; norms: NormMap }) {
  const q = useQuery(teacherCompassQuery(userId, studentId, asRespondent(result.respondent)));
  const [selected, setSelected] = useState<string | null>(null);
  if (q.isPending) return <p className="compass-card p-6">Loading enrolled class profiles…</p>;
  if (q.isError) return <p className="compass-card p-6" role="alert">Class profiles could not load.</p>;
  const ids = [...new Set(q.data.roster.flatMap((r) => r.student ? [r.student.id] : []))];
  const profile = classProfile(q.data.results, ids, asRespondent(result.respondent));
  const lookup = { ...norms, ...q.data.norms };
  const picked = profile.rows.find((r) => r.id === selected);
  return <div data-testid="teacher-class-report">
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">{[
      { label: "Students profiled", value: String(profile.count) }, { label: "Class avg /4", value: fmtScore(profile.average) },
      { label: "Strongest dimension", value: profile.count ? profile.strongest?.name ?? "—" : "—" },
      { label: "Growth opportunity", value: profile.count ? profile.growth[0]?.name ?? "—" : "—" },
    ].map((tile) => <article className="compass-card flex min-h-28 flex-col items-center justify-center p-4 text-center" key={tile.label}><p className={tile.label.includes("dimension") || tile.label === "Growth opportunity" ? "text-base font-bold text-primary" : "text-3xl font-bold text-primary"}>{tile.value}</p><p className="mt-1 text-xs text-muted-foreground">{tile.label}</p></article>)}</div>
    <section className="compass-card mb-5 p-6"><h2>Class Average by Dimension</h2><p className="compass-subtitle">Average score out of 4 across enrolled students · {q.data.listings.map((l) => l.title).join(", ")}</p><div className="mt-4 h-52" role="img" aria-label="Class Average by Dimension bar chart"><ClassBar dimensions={profile.dimensions} /></div></section>
    <section className="compass-card compass-recommendations mb-5 p-6"><h2 className="flex items-center gap-2"><Lightbulb className="size-4" />Recommended instructional focus areas</h2><p className="compass-subtitle mb-4">Dimensions where the class average suggests targeted instructional attention.</p>
      <ul className="mb-4 list-disc pl-5 text-sm"><li>Encourage productive struggle</li><li>Guide students to explore multiple information sources</li><li>Promote question-driven discussions</li></ul>
      {profile.count > 0 && profile.growth.map((d) => <article key={d.key} className={`compass-growth-card ${DIMENSION_TONE[d.key]}`}><div className="flex flex-wrap gap-2"><h3 className="font-sans text-sm font-bold">{d.name}</h3><LevelChip score={d.value ?? 1} /></div><p className="compass-subtitle my-3">{TEMPLATE_DIMENSIONS[d.key].skill}</p><p className="compass-tip-text border-t border-report-tip-border pt-3 text-xs font-semibold">Strategy: {TEMPLATE_DIMENSIONS[d.key].teacherStrategy}</p><p className="mt-2 text-xs text-muted-foreground">Per-dimension strategy · provisional — pending finalization</p></article>)}
    </section>
    <section className="compass-card p-6"><h2>Individual Profiles</h2><p className="compass-subtitle mb-4">Click "View" to open any student's full detailed report</p><div className="overflow-x-auto"><table className="compass-table"><thead><tr><th>Student</th>{DIMENSIONS.map((d) => <th key={d.key} title={d.name}><span className={DIMENSION_TONE[d.key]}><span className="compass-dot inline-block" /></span> {TEMPLATE_DIMENSIONS[d.key].short}</th>)}<th>Status</th><th /></tr></thead><tbody>{profile.rows.map((r) => <tr key={r.id}><td><strong>{q.data.roster.find((e) => e.student?.id === r.student_record_id)?.student?.name}</strong><p className="mt-1 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</p></td>{readScores(r).map((d) => <td className="text-center" key={d.key}><LevelChip score={d.value} /><div className="mt-1"><PercentileBadge value={lookup[r.id]?.dimensions[d.key]} /></div></td>)}<td><LevelChip score={r.overall_score ?? 1} /></td><td><Button variant="outline" size="sm" onClick={() => setSelected(r.id)}><Eye className="size-3" />View</Button></td></tr>)}{!profile.count && <tr><td colSpan={10} className="text-center text-muted-foreground">More students will appear as they complete the survey.</td></tr>}</tbody></table></div></section>
    {picked && <div className="compass-card mt-5 p-6"><div className="mb-4 flex justify-between"><h2>Individual curiosity profile</h2><Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Close</Button></div><OverallProfile result={picked} norms={lookup[picked.id]} /><CuriosityRadar result={picked} /><Button asChild variant="outline"><Link to="/compass/$resultId" params={{ resultId: picked.id }}>Open full report</Link></Button></div>}
  </div>;
}
function ClassBar({ dimensions }: { dimensions: { key: keyof typeof DIMENSION_TONE; value: number | null }[] }) {
  return <svg viewBox="0 0 560 180" className="size-full" preserveAspectRatio="xMidYMid meet">
    {[0, 1, 2, 3, 4].map((n) => <g key={n}><line x1={32} y1={148 - n * 34.5} x2={560} y2={148 - n * 34.5} stroke="var(--report-border)" /><text x={25} y={152 - n * 34.5} textAnchor="end" fontSize={10} fill="var(--muted-foreground)">{n}</text></g>)}
    {dimensions.map((d, i) => { const x = 55 + i * 68; const height = (d.value ?? 0) / 4 * 138; return <g key={d.key} className={DIMENSION_TONE[d.key]}><rect x={x} y={148 - height} width={48} height={height} rx={4} fill="var(--dimension-color)" /><text x={x + 24} y={144 - height} textAnchor="middle" fontSize={10} fill="var(--muted-foreground)">{fmtScore(d.value)}</text><text x={x + 24} y={166} textAnchor="middle" fontSize={10} fill="var(--muted-foreground)">{TEMPLATE_DIMENSIONS[d.key].short}</text></g>; })}
  </svg>;
}
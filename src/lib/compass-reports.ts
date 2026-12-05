import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { asRespondent, DIMENSIONS, type CompassResult, type DimensionKey, type Respondent } from "./compass";

export type ReportNorms = { count: number; overall: number | null; dimensions: Record<DimensionKey, number | null> };
export type NormMap = Record<string, ReportNorms>;
/** Only a child's own student self-report view exposes individual answers. */
export function canViewItemResponses(audience: "student" | "parent" | "teacher", respondent: Respondent): boolean {
  return audience === "student" && respondent === "student";
}
export const DIMENSION_DESCRIPTIONS: Record<DimensionKey, string> = {
  exploration: "Noticing what sparks interest and following that interest to explore and learn more.",
  persistence: "Staying with an idea and trying different approaches to understand it better.",
  challenge: "Continuing to explore through uncertainty, mistakes, and unfamiliar ideas.",
  questions: "Asking why, how, and follow-up questions to make sense of ideas.",
  perspective: "Exploring other people's viewpoints, ideas, and experiences.",
  experiential: "Learning by trying new experiences, testing ideas, and experimenting.",
  tools: "Exploring and comparing information sources and reflecting on resources used.",
};
export const DIMENSION_TONE: Record<DimensionKey, string> = {
  exploration: "compass-exploration", persistence: "compass-persistence", challenge: "compass-challenge",
  questions: "compass-questions", perspective: "compass-perspective", experiential: "compass-experiential", tools: "compass-tools",
};

/** Empirical midrank; latest per distinct respondent, never count retakes as new people. */
export function empiricalPercentile(score: number, respondents: { id: string; date: string; score: number }[]): number | null {
  const latest = new Map<string, { date: string; score: number }>();
  for (const r of respondents) {
    const old = latest.get(r.id);
    if (!old || r.date > old.date) latest.set(r.id, r);
  }
  const values = [...latest.values()].map((r) => r.score);
  if (values.length < 3) return null;
  return Math.round(100 * (values.filter((s) => s < score).length + 0.5 * values.filter((s) => s === score).length) / values.length);
}
export function classProfile(results: CompassResult[], studentIds: string[], respondent: Respondent) {
  const ids = new Set(studentIds);
  const latest = new Map<string, CompassResult>();
  for (const r of results) {
    if (!ids.has(r.student_record_id) || asRespondent(r.respondent) !== respondent) continue;
    const prev = latest.get(r.student_record_id);
    if (!prev || r.created_at > prev.created_at) latest.set(r.student_record_id, r);
  }
  const rows = [...latest.values()];
  const dimensions = DIMENSIONS.map((d) => ({ ...d, value: rows.length ? rows.reduce((sum, r) => {
    const s = r.scores as Record<string, unknown>;
    const value = s[d.key];
    return sum + (typeof value === "number" ? value : 0);
  }, 0) / rows.length : null }));
  const sorted = [...dimensions].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  return { rows, dimensions, count: rows.length, average: rows.length ? rows.reduce((sum, r) => sum + (r.overall_score ?? 0), 0) / rows.length : null, strongest: sorted[0], growth: sorted.slice(-2).reverse() };
}
export const reportNormsQuery = (ids: string[]) => queryOptions({
  queryKey: ["compass-norms", ...ids],
  queryFn: async (): Promise<NormMap> => {
    if (!ids.length) return {};
    const r = await supabase.rpc("compass_report_norms", { _result_ids: ids.slice(0, 100) });
    if (r.error) throw r.error;
    return r.data as unknown as NormMap;
  },
});

/** Class reads remain browser/RLS scoped, with enrolled roster only. */
export const teacherCompassQuery = (userId: string, studentId: string, respondent: Respondent) => queryOptions({
  queryKey: ["teacher-compass", userId, studentId, respondent],
  queryFn: async () => {
    const role = await supabase.from("user_roles").select("role").eq("user_id", userId);
    if (role.error) throw role.error;
    const admin = role.data?.some((r) => r.role === "admin");
    if (!admin && !role.data?.some((r) => r.role === "teacher")) throw new Error("Approved instructor access is required.");
    const e = await supabase.from("enrollments").select("listing_id").eq("student_record_id", studentId).limit(50);
    if (e.error) throw e.error;
    const ids = e.data.map((r) => r.listing_id);
    let l = supabase.from("listings").select("id,title,provider_id").in("id", ids).order("created_at").limit(50);
    if (!admin) l = l.eq("provider_id", userId);
    const listings = await l;
    if (listings.error) throw listings.error;
    const classIds = listings.data.map((r) => r.id);
    const roster = await supabase.from("enrollments").select("listing_id,student:student_records(id,name)").in("listing_id", classIds).order("created_at").limit(300);
    if (roster.error) throw roster.error;
    const studentIds = [...new Set(roster.data.flatMap((r) => r.student ? [r.student.id] : []))];
    const results = await supabase.from("compass_results").select("*").in("student_record_id", studentIds).eq("respondent", respondent).order("created_at", { ascending: false }).limit(500);
    if (results.error) throw results.error;
    const latest = classProfile(results.data, studentIds, respondent).rows;
    const norms = await supabase.rpc("compass_report_norms", { _result_ids: latest.slice(0, 100).map((r) => r.id) });
    if (norms.error) throw norms.error;
    return { listings: listings.data, roster: roster.data, results: results.data, norms: norms.data as unknown as NormMap };
  },
});
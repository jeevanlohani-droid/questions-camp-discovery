import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type CompassResult = Tables<"compass_results">;
export type DimensionKey = "exploration" | "persistence" | "challenge" | "experiential" | "tools" | "questions" | "reflection";
export type Dimension = { key: DimensionKey; name: string; courseSlug: string; questions: string[] };

/** Placeholder question bank (kid-friendly) until the official bank is supplied. Order must match the database scorer. */
export const DIMENSIONS: Dimension[] = [
  { key: "exploration", name: "Exploration Drive", courseSlug: "curiosity-launch", questions: ["I like to explore new places, even if I've never been there before.", "When I see something unusual, I go and take a closer look.", "I enjoy trying things I've never done before.", "I look for new things to learn about on my own."] },
  { key: "persistence", name: "Cognitive Persistence", courseSlug: "evidence-expedition", questions: ["When a puzzle is hard, I keep trying instead of giving up.", "I stay with a tricky problem until I figure it out.", "If my first idea doesn't work, I try another way.", "I can keep thinking about one question for a long time."] },
  { key: "challenge", name: "Comfort with Challenge", courseSlug: "fact-finders", questions: ["I like activities that make me think hard.", "It's okay with me when I don't know the answer yet.", "I choose the harder challenge when I get the chance.", "Making mistakes helps me learn."] },
  { key: "experiential", name: "Experiential Curiosity", courseSlug: "wonder-workshop", questions: ["I like to learn by touching, building or doing.", "I want to see how things work by trying them myself.", "I enjoy experiments, even when they get messy.", "I notice sounds, smells and textures around me."] },
  { key: "tools", name: "Information & Tool Use", courseSlug: "source-detectives", questions: ["When I want to know something, I look it up in a book or online.", "I ask a grown-up to help me find out more.", "I use tools like rulers, maps or magnifying glasses to find answers.", "I check if what I read is true."] },
  { key: "questions", name: "Question-Asking", courseSlug: "question-quest", questions: ["I ask 'why' and 'how' questions.", "I ask questions in class or at home.", "One question often leads me to another question.", "I wonder about things nobody has asked me about."] },
  { key: "reflection", name: "Reflection", courseSlug: "wonder-workshop", questions: ["After I learn something, I think about what it means.", "I think about how I solved a problem.", "I can explain what I learned to someone else.", "I think about what I would do differently next time."] },
];

export const SCALE = ["Never", "Rarely", "Sometimes", "Often", "Always"] as const;
export type Band = "Emerging" | "Developing" | "Strong" | "Exceptional";

/** Mirrors public.compass_compute: dimension % = (mean − 1) / 4; percentile from the overall % (provisional norms). */
export function scoreCompass(answers: Record<DimensionKey, number[]>) {
  const scores = {} as Record<DimensionKey, number>;
  for (const d of DIMENSIONS) {
    const a = answers[d.key];
    if (!a.length || a.some((v) => ![1, 2, 3, 4, 5].includes(v))) throw new Error(`Invalid answers for ${d.key}`);
    scores[d.key] = Math.round(((a.reduce((s, v) => s + v, 0) / a.length - 1) / 4) * 100);
  }
  const overall = Math.round(Object.values(scores).reduce((s, v) => s + v, 0) / DIMENSIONS.length);
  const percentile = Math.min(99, Math.max(1, Math.round((overall - 20) * 1.25)));
  return { scores, overall, percentile, band: bandFor(percentile) };
}
export function bandFor(p: number): Band {
  return p < 25 ? "Emerging" : p < 50 ? "Developing" : p < 85 ? "Strong" : "Exceptional";
}
export function readScores(r: Pick<CompassResult, "scores">) {
  const s = (r.scores ?? {}) as Record<string, unknown>;
  return DIMENSIONS.map((d) => ({ ...d, value: typeof s[d.key] === "number" ? (s[d.key] as number) : 0 }));
}
export function strengthAndGrowth(r: Pick<CompassResult, "scores">) {
  const list = readScores(r);
  const sorted = [...list].sort((a, b) => b.value - a.value);
  return { strongest: sorted[0]!, growth: sorted[sorted.length - 1]! };
}
export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

/** Full profile is decided by active course enrolment, never by owning a result. */
export const compassStudentQuery = (studentId: string) =>
  queryOptions({
    queryKey: ["compass", studentId],
    queryFn: async () => {
      const [s, r, e] = await Promise.all([
        supabase.from("student_records").select("*").eq("id", studentId).maybeSingle(),
        supabase.from("compass_results").select("*").eq("student_record_id", studentId).order("created_at").limit(50),
        supabase.from("enrollments").select("id").eq("student_record_id", studentId).limit(1),
      ]);
      if (s.error) throw s.error;
      if (r.error) throw r.error;
      if (e.error) throw e.error;
      return { student: s.data, results: r.data ?? [], enrolled: (e.data ?? []).length > 0 };
    },
  });

export const compassHomeQuery = (userId: string) =>
  queryOptions({
    queryKey: ["compass-home", userId],
    queryFn: async () => {
      const [s, p, r, e] = await Promise.all([
        supabase.from("student_records").select("*").or(`parent_id.eq.${userId},user_id.eq.${userId}`).order("created_at").limit(50),
        supabase.from("payments").select("id").eq("user_id", userId).eq("kind", "compass").eq("status", "paid").limit(100),
        supabase.from("compass_results").select("id,student_record_id,entitlement,percentile,band,created_at").order("created_at", { ascending: false }).limit(200),
        supabase.from("enrollments").select("student_record_id").limit(300),
      ]);
      for (const q of [s, p, r, e]) if (q.error) throw q.error;
      const students = s.data ?? [];
      const ids = new Set(students.map((x) => x.id));
      const results = (r.data ?? []).filter((x) => ids.has(x.student_record_id));
      const credits = (p.data ?? []).length - results.filter((x) => x.entitlement === "standalone").length;
      const enrolled = new Set((e.data ?? []).map((x) => x.student_record_id));
      return { students, results, credits, enrolled };
    },
  });

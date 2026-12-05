import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type CompassResult = Tables<"compass_results">;
export type DimensionKey = "exploration" | "persistence" | "challenge" | "questions" | "perspective" | "experiential" | "tools";
export type Dimension = { key: DimensionKey; name: string; courseSlug: string; questions: string[] };

/** Curiosity Compass v9.0 (Pilot) master list: 28 items, 4 per dimension, in master-list order. Order must match public.compass_compute. */
export const DIMENSIONS: Dimension[] = [
  { key: "exploration", name: "Exploration Drive", courseSlug: "curiosity-launch", questions: ["I felt excited or interested when I noticed something new or unfamiliar.", "I focused on things that caught my interest, even if they were not part of coursework.", "I explored a topic, object, or idea simply because it interested me.", "I looked for more information when something caught my interest."] },
  { key: "persistence", name: "Cognitive Persistence", courseSlug: "evidence-expedition", questions: ["I kept working on something because I really wanted to understand it.", "I tried different ways to figure something out when my first idea didn't work.", "I stayed focused on figuring something out until I understood it better.", "When something was confusing at first, I kept trying different ways until it made more sense to me."] },
  { key: "challenge", name: "Comfort with Challenge", courseSlug: "fact-finders", questions: ["I kept exploring an idea even when it felt difficult or confusing.", "I was willing to think about questions even when there was no clear or easy answer.", "I stayed calm and kept learning when I made mistakes.", "I kept thinking about ideas that were different from my usual way of thinking."] },
  { key: "questions", name: "Questioning for Understanding", courseSlug: "question-quest", questions: ["I asked questions when I wanted to understand something more clearly.", "I asked why or how questions to understand ideas more deeply.", "I asked follow-up questions when an explanation was not clear to me.", "I asked questions that helped me make sense of ideas or connect them to what I already knew."] },
  { key: "perspective", name: "Perspective Curiosity", courseSlug: "debate-and-dialogue", questions: ["I was curious about how other people think about a topic or idea.", "I asked others to share their opinions or experiences because I wanted to understand their viewpoints.", "I tried to understand why people see things differently from me.", "I listened to others so I could learn from their ideas or experiences."] },
  { key: "experiential", name: "Experiential Curiosity", courseSlug: "wonder-workshop", questions: ["I enjoyed trying new activities, tasks, or challenges.", "I tested my ideas by trying them out to see what would happen.", "I tried new ways of doing things to learn what worked best.", "I was interested in trying experiences that were different from what I normally do."] },
  { key: "tools", name: "Information Exploration & Tool Use", courseSlug: "source-detectives", questions: ["I used books, websites, AI tools, or other resources to learn more about something I was studying.", "I compared information from different sources to understand a topic better.", "I looked for information from different sources when I wanted to learn more about something.", "I thought about what I learned after using a tool or resource."] },
];

/** v9.0 presentation order, by master-list number (1–28); items are still scored into their dimension. */
export const PRESENTATION_ORDER = [3, 9, 14, 22, 6, 18, 25, 1, 11, 7, 16, 23, 2, 20, 27, 5, 12, 15, 21, 4, 17, 26, 8, 10, 13, 24, 19, 28];
export const ITEMS = PRESENTATION_ORDER.map((num) => {
  const dim = DIMENSIONS[Math.floor((num - 1) / 4)]!;
  const i = (num - 1) % 4;
  return { num, dim, i, q: dim.questions[i]! };
});

export const SCALE = ["Rarely", "Sometimes", "Often", "Very Often"] as const;
export type Band = "Emerging" | "Developing" | "Strong" | "Very Strong";

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Mirrors public.compass_compute: dimension = mean of its items (1–4); overall = mean of all 28 items. */
export function scoreCompass(answers: Record<DimensionKey, number[]>) {
  const scores = {} as Record<DimensionKey, number>;
  let total = 0, count = 0;
  for (const d of DIMENSIONS) {
    const a = answers[d.key];
    if (!a || a.length !== d.questions.length || a.some((v) => ![1, 2, 3, 4].includes(v))) throw new Error(`Invalid answers for ${d.key}`);
    const sum = a.reduce((s, v) => s + v, 0);
    scores[d.key] = r2(sum / a.length);
    total += sum; count += a.length;
  }
  const overall = r2(total / count);
  return { scores, overall, band: bandFor(overall) };
}
/** Bands judged on the score rounded to one decimal: 1.0–1.9, 2.0–2.9, 3.0–3.5, 3.6–4.0. */
export function bandFor(score: number): Band {
  const s = Math.round(score * 10) / 10;
  return s < 2 ? "Emerging" : s < 3 ? "Developing" : s < 3.6 ? "Strong" : "Very Strong";
}
export const fmtScore = (n: number | null | undefined) => (typeof n === "number" ? n.toFixed(2) : "—");
export function readScores(r: Pick<CompassResult, "scores">) {
  const s = (r.scores ?? {}) as Record<string, unknown>;
  return DIMENSIONS.map((d) => ({ ...d, value: typeof s[d.key] === "number" ? (s[d.key] as number) : 0 }));
}
export function strengthAndGrowth(r: Pick<CompassResult, "scores">) {
  const list = readScores(r);
  const sorted = [...list].sort((a, b) => b.value - a.value);
  return { strongest: sorted[0]!, growth: sorted[sorted.length - 1]! };
}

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
        supabase.from("compass_results").select("id,student_record_id,entitlement,overall_score,band,created_at").order("created_at", { ascending: false }).limit(200),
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

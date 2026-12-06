import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { CompassAccess } from "./compass-retakes";

export type CompassResult = Tables<"compass_results">;
export type DimensionKey = "exploration" | "persistence" | "challenge" | "questions" | "perspective" | "experiential" | "tools";
export type Dimension = { key: DimensionKey; name: string; courseSlug: string; questions: string[] };
export type Respondent = "student" | "parent";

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
/** Parent-observer wording (provisional — pending finalization), same master-list numbering as DIMENSIONS. */
export const PARENT_QUESTIONS: Record<DimensionKey, string[]> = {
  exploration: ["My child seemed excited or interested when noticing something new or unfamiliar.", "My child focused on things that caught their interest, even if they were not part of schoolwork.", "My child explored a topic, object, or idea simply because it interested them.", "My child looked for more information when something caught their interest."],
  persistence: ["My child kept working on something because they really wanted to understand it.", "My child tried different ways to figure something out when their first idea didn't work.", "My child stayed focused on figuring something out until they understood it better.", "When something was confusing at first, my child kept trying different ways until it made more sense to them."],
  challenge: ["My child kept exploring an idea even when it felt difficult or confusing.", "My child was willing to think about questions even when there was no clear or easy answer.", "My child stayed calm and kept learning when they made mistakes.", "My child kept thinking about ideas that were different from their usual way of thinking."],
  questions: ["My child asked questions when they wanted to understand something more clearly.", "My child asked why or how questions to understand ideas more deeply.", "My child asked follow-up questions when an explanation was not clear to them.", "My child asked questions that helped them make sense of ideas or connect them to what they already knew."],
  perspective: ["My child was curious about how other people think about a topic or idea.", "My child asked others to share their opinions or experiences to understand their viewpoints.", "My child tried to understand why people see things differently from them.", "My child listened to others to learn from their ideas or experiences."],
  experiential: ["My child enjoyed trying new activities, tasks, or challenges.", "My child tested their ideas by trying them out to see what would happen.", "My child tried new ways of doing things to learn what worked best.", "My child was interested in trying experiences that were different from what they normally do."],
  tools: ["My child used books, websites, AI tools, or other resources to learn more about something they were studying.", "My child compared information from different sources to understand a topic better.", "My child looked for information from different sources when they wanted to learn more about something.", "My child thought about what they learned after using a tool or resource."],
};

export const VERSION_LABEL: Record<Respondent, string> = { student: "Student self-report", parent: "Parent version (provisional — pending finalization)" };
export const INTRO: Record<Respondent, string> = {
  student: "Think about your learning experiences during the past month. For each statement, choose how often it was true for you. There are no right or wrong answers. Answer honestly based on what you usually did, not what you think you should do.",
  parent: "Think about your child's learning experiences during the past month. For each statement, choose how often it was true for your child. There are no right or wrong answers. Answer honestly based on what your child usually did, not what you think they should do.",
};
export const ETHICS_NOTE = "Participation is voluntary. Responses are confidential, and results are used for learning support, not grading.";

export function itemsFor(respondent: Respondent) {
  return PRESENTATION_ORDER.map((num) => {
    const dim = DIMENSIONS[Math.floor((num - 1) / 4)]!;
    const i = (num - 1) % 4;
    return { num, dim, i, q: respondent === "parent" ? PARENT_QUESTIONS[dim.key][i]! : dim.questions[i]! };
  });
}
export const ITEMS = itemsFor("student");

/** Supportive, non-evaluative guidance per dimension (placeholder copy until the guide's wording is supplied). */
export const GUIDANCE: Record<DimensionKey, { home: string; strategy: string }> = {
  exploration: { home: "Notice what sparks their interest and make time to follow it together.", strategy: "Open lessons with a surprising object or question and leave room for student-chosen tangents." },
  persistence: { home: "Praise the effort and strategies they try, not just the answer.", strategy: "Model productive struggle and celebrate a second or third approach, not only the first." },
  challenge: { home: "Share your own mistakes and what you learned from them.", strategy: "Offer open-ended problems with no single answer and normalise mistakes as data." },
  questions: { home: "Encourage questions at home and wonder aloud together: \"Why do you think…?\"", strategy: "Use question-generation routines and give credit for strong follow-up questions." },
  perspective: { home: "Discuss ideas at home and ask how someone else might see them.", strategy: "Use structured discussion and perspective-switching prompts so students hear varied viewpoints." },
  experiential: { home: "Support exploring new interests — a new hobby, recipe or experiment.", strategy: "Build in hands-on testing: predict, try, observe, revise." },
  tools: { home: "Explore a question together using a book, a website and a person, then compare.", strategy: "Teach source comparison and end research tasks with a short reflection on what was learned." },
};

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
/** Top-two strengths and two growth areas, for the guide-style feedback. */
export function strengthsAndGrowth(r: Pick<CompassResult, "scores">) {
  const sorted = [...readScores(r)].sort((a, b) => b.value - a.value);
  return { strengths: sorted.slice(0, 2), growth: sorted.slice(-2).reverse() };
}
export const asRespondent = (v: string | null | undefined): Respondent => (v === "parent" ? "parent" : "student");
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
      const [s, r, e, studentAccess, parentAccess] = await Promise.all([
        supabase.from("student_records").select("*").eq("id", studentId).maybeSingle(),
        supabase.from("compass_results").select("*").eq("student_record_id", studentId).order("created_at").limit(50),
        supabase.rpc("active_course_enrollment", { _student: studentId }),
        supabase.rpc("compass_access", { _student_id: studentId, _respondent: "student" }),
        supabase.rpc("compass_access", { _student_id: studentId, _respondent: "parent" }),
      ]);
      if (s.error) throw s.error;
      if (r.error) throw r.error;
      if (e.error) throw e.error;
      if (studentAccess.error) throw studentAccess.error;
      if (parentAccess.error) throw parentAccess.error;
      return { student: s.data, results: r.data ?? [], enrolled: e.data === true, access: { student: studentAccess.data as unknown as CompassAccess, parent: parentAccess.data as unknown as CompassAccess } };
    },
  });

export const compassHomeQuery = (userId: string) =>
  queryOptions({
    queryKey: ["compass-home", userId],
    queryFn: async () => {
      const [s, p, r, e, a] = await Promise.all([
        supabase.from("student_records").select("*").or(`parent_id.eq.${userId},user_id.eq.${userId}`).order("created_at").limit(50),
        supabase.from("payments").select("id").eq("user_id", userId).eq("kind", "compass").eq("status", "paid").limit(100),
        supabase.from("compass_results").select("id,student_record_id,entitlement,respondent,overall_score,band,created_at").order("created_at", { ascending: false }).limit(200),
        supabase.from("enrollments").select("student_record_id").limit(300),
        supabase.rpc("compass_access_list"),
      ]);
      for (const q of [s, p, r, e, a]) if (q.error) throw q.error;
      const students = s.data ?? [];
      const ids = new Set(students.map((x) => x.id));
      const results = (r.data ?? []).filter((x) => ids.has(x.student_record_id));
      const paid = (p.data ?? []).length;
      const credits = {
        student: paid - results.filter((x) => x.entitlement === "standalone" && x.respondent === "student").length,
        parent: paid - results.filter((x) => x.entitlement === "standalone" && x.respondent === "parent").length,
      };
      const access = (a.data ?? []) as unknown as { student_id: string; student: CompassAccess; parent: CompassAccess }[];
      const enrolled = new Set(access.filter(x => x.student.enrolled || x.parent.enrolled).map(x => x.student_id));
      return { students, results, credits, enrolled, access };
    },
  });

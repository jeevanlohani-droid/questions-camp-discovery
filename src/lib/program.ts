import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Level = Tables<"levels">;
export type Course = Pick<Tables<"courses">, "id" | "slug" | "title" | "summary" | "level_number" | "level_color" | "position"> & Partial<Pick<Tables<"courses">, "artifact_name" | "week_count">>;
export type LevelStatus = "completed" | "in_progress" | "locked";
export type LevelProgress = { level: Level; courses: (Course & { done: boolean })[]; doneCount: number; status: LevelStatus };

export const TOTAL_COURSES = 15;

export const ladderQuery = queryOptions({
  queryKey: ["ladder"],
  queryFn: async () => {
    const [l, c] = await Promise.all([
      supabase.from("levels").select("*").order("number"),
      supabase.from("courses").select("*").order("level_number").order("position"),
    ]);
    if (l.error) throw l.error;
    if (c.error) throw c.error;
    return { levels: l.data ?? [], courses: c.data ?? [] };
  },
  staleTime: 5 * 60_000,
});

/** Levels unlock in order: a level is locked until every course in the previous level is complete. */
export function computeJourney(levels: Level[], courses: Course[], completedCourseIds: Set<string>) {
  const sorted = [...levels].sort((a, b) => a.number - b.number);
  let previousComplete = true;
  const progress: LevelProgress[] = sorted.map((level) => {
    const lc = courses.filter((c) => c.level_number === level.number).sort((a, b) => a.position - b.position)
      .map((c) => ({ ...c, done: completedCourseIds.has(c.id) }));
    const doneCount = lc.filter((c) => c.done).length;
    const complete = lc.length > 0 && doneCount === lc.length;
    const status: LevelStatus = !previousComplete ? "locked" : complete ? "completed" : "in_progress";
    previousComplete = previousComplete && complete;
    return { level, courses: lc, doneCount, status };
  });
  const totalDone = progress.filter((p) => p.status !== "locked").reduce((n, p) => n + p.doneCount, 0);
  const current = progress.find((p) => p.status === "in_progress") ?? null;
  return { progress, totalDone, current, totalCourses: courses.length };
}

export function journeySummary(totalDone: number, current: LevelProgress | null, totalCourses = TOTAL_COURSES) {
  return `${totalDone} of ${totalCourses} courses · ${current ? `Level ${current.level.number} in progress` : "All levels complete"}`;
}

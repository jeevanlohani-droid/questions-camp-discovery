import { computeJourney, type Course, type Level } from "./program";

/** Growth match stays first; enrollment actions still follow the fixed level unlocks. */
export function compassRecommendations(levels: Level[], courses: Course[], completed: Set<string>, growthSlug: string, publishedCourseIds: Set<string> = new Set()) {
  const journey = computeJourney(levels, courses, completed);
  const sorted = [...courses].sort((a, b) => a.level_number - b.level_number || a.position - b.position);
  const matched = sorted.find((c) => c.slug === growthSlug);
  const unlocked = sorted.filter((c) => journey.progress.some((p) => p.level.number === c.level_number && p.status !== "locked"));
  const first = matched ?? unlocked.find((c) => !completed.has(c.id)) ?? unlocked[0];
  const candidates = unlocked.filter((c) => c.id !== first?.id && !completed.has(c.id));
  const next = candidates.find((c) => publishedCourseIds.has(c.id)) ?? candidates[0] ?? unlocked.find((c) => c.id !== first?.id);
  return [first, next].flatMap((course, i) => {
    if (!course) return [];
    const locked = journey.progress.find((p) => p.level.number === course.level_number)?.status === "locked";
    return [{ course, kind: i === 0 && matched ? "growth" as const : "next" as const, locked, prerequisiteLevel: locked ? course.level_number - 1 : null }];
  });
}
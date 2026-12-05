import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { courseImage } from "@/lib/brand";
import { courseAvailable, storedCourseTier, monthlyPrice, type Modality } from "@/lib/pricing";
import { programPricesQuery, type CourseSession } from "@/lib/course-catalogue";
import type { Course } from "@/lib/program";

export type { CourseSession } from "@/lib/course-catalogue";

export function ProgramCourseCard({ course, sessions, recommendation }: { course: Course; sessions: CourseSession[]; recommendation?: { childName: string; studentId: string; copy: string; prerequisiteLevel: number | null } }) {
  const { data: prices } = useSuspenseQuery(programPricesQuery);
  const [modality, setModality] = useState<Modality>(sessions.some((s) => s.format === "in_person") ? "in_person" : "online");
  const offered = sessions.filter((s) => s.format === modality);
  const tier = storedCourseTier(prices, course.level_number, modality);
  const available = courseAvailable(course.level_number, course.position, modality, offered.length > 0);
  const popular = course.level_number === 1 && course.position === 1;
  return (
    <article className={`flex flex-col overflow-hidden rounded-lg border bg-card ${popular ? "border-accent ring-1 ring-accent" : "border-border"}`}>
      {popular && <p className="flex min-h-8 items-center justify-center gap-1 bg-accent px-2 py-1 text-center text-xs font-bold text-accent-foreground"><Sparkles className="h-3 w-3" aria-hidden />START HERE · MOST POPULAR</p>}
      <div className="relative">
        <img src={courseImage(course.level_number, modality)} alt={modality === "online" ? "A child exploring ideas from home" : "Curious children sharing ideas in class"} className="aspect-[2/1] w-full object-cover" loading="lazy" />
        {!available && <span className="absolute right-3 top-3 rounded bg-card px-2 py-1 text-xs font-semibold text-muted-foreground">Coming Soon</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-semibold leading-snug">{course.title}</h3>
          <span className={`level-badge level-tone-${course.level_number}`}>L{course.level_number}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{recommendation?.copy ?? course.summary}</p>
        {recommendation?.prerequisiteLevel != null && <p className="mt-2 text-xs font-semibold text-primary">Complete Level {recommendation.prerequisiteLevel} before enrolling in Level {course.level_number}.</p>}
        <div className="mt-4 flex gap-1" role="group" aria-label={`${course.title} modality`}>
          {(["online", "in_person"] as const).map((mode) => <Button key={mode} variant={modality === mode ? "default" : "outline"} size="sm" aria-pressed={modality === mode} onClick={() => setModality(mode)} className="h-7 px-2 text-xs">{mode === "online" ? "Virtual" : "In-Person"}</Button>)}
        </div>
        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
          {tier && <p className="font-semibold text-primary">✓ Curiosity Compass included</p>}
          {offered.length > 0 && <p className="flex items-start gap-1"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /><span>Available at: {[...new Set(offered.map((s) => s.location || s.provider?.display_name || "Online"))].join(", ")}</span></p>}
          {!offered.length && <p>{available ? "Virtual · Enrollment opening soon" : "Sessions coming soon"}</p>}
        </div>
        <p className="mt-auto pt-5 text-sm font-semibold text-foreground">{tier ? monthlyPrice(tier.monthlyCents, tier.months) : "Contact us for pricing"}</p>
        <div className="mt-3 space-y-2">
          {recommendation?.prerequisiteLevel != null ? <Button className="w-full" disabled>Enrol {recommendation.childName}</Button> : offered.length ? offered.map((s) => <Button key={s.id} asChild className="w-full"><Link to="/listings/$id" params={{ id: s.id }} search={recommendation ? { child: recommendation.studentId } : {}}>{recommendation ? `Enrol ${recommendation.childName}` : offered.length > 1 ? s.provider?.display_name || "View session" : "View Course"}</Link></Button>) : <Button className="w-full" disabled>{recommendation ? `Enrol ${recommendation.childName} · Coming Soon` : "Available Soon"}</Button>}
        </div>
      </div>
    </article>
  );
}
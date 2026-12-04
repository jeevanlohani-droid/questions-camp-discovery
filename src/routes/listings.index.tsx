import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { CompassBuy } from "@/components/compass-buy";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ladderQuery } from "@/lib/program";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProgramCourseCard, type CourseSession } from "@/components/program-course-card";
import { brandImages } from "@/lib/brand";
import { COMPASS_PRICE_CENTS } from "@/lib/pricing";

const sessionsQuery = queryOptions({
  queryKey: ["listings", "by-course"],
  queryFn: async () => {
    const { data, error } = await supabase.from("listings")
      .select("id, course_id, format, location, provider:profiles!listings_provider_id_fkey(display_name)")
      .eq("status", "published").not("course_id", "is", null).order("start_date", { ascending: true, nullsFirst: false }).limit(200);
    if (error) throw error;
    return (data ?? []) as unknown as CourseSession[];
  },
});

export const Route = createFileRoute("/listings/")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(ladderQuery), context.queryClient.ensureQueryData(sessionsQuery)]),
  head: () => ({
    meta: [
      { title: "The Program Ladder — QuestionsCamp Marketplace" },
      { name: "description", content: "15 courses across 5 colour levels, from Curious Minds to Innovate & Lead." },
      { property: "og:title", content: "The QuestionsCamp Program Ladder" },
      { property: "og:description", content: "15 courses across 5 colour levels, from Curious Minds to Innovate & Lead." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p className="p-10 text-center">Couldn't load the program. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Not found.</p>,
  component: Browse,
});

function Browse() {
  const { data: { levels, courses } } = useSuspenseQuery(ladderQuery);
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const [search, setSearch] = useState(Route.useSearch().q ?? "");
  const [center, setCenter] = useState("");
  const visible = courses.filter((c) => (!search || `${c.title} ${c.summary}`.toLowerCase().includes(search.toLowerCase())) && (!center || sessions.some((s) => s.course_id === c.id && s.provider?.display_name === center)));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Browse Courses</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">The Questions Camp Program Ladder · 15 courses, 5 levels of curiosity.</p>
      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap gap-3">
        <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden /><Input aria-label="Search courses" placeholder="Search courses…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 pl-9" /></div>
        <select aria-label="Filter by center" value={center} onChange={(e) => setCenter(e.target.value)} className="h-10 max-w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">All centers & teachers</option>{[...new Set(sessions.map((s) => s.provider?.display_name).filter((s): s is string => !!s))].map((name) => <option key={name}>{name}</option>)}</select>
      </div>
      <div className="mt-10 space-y-12">
        {levels.filter((lv) => visible.some((c) => c.level_number === lv.number)).map((lv) => (
          <section key={lv.number} aria-labelledby={`level-${lv.number}`}>
            <div className="flex items-center gap-3">
              <span className={`level-badge level-tone-${lv.number}`}>L{lv.number}</span>
              <h2 id={`level-${lv.number}`} className={`level-heading level-tone-${lv.number} text-2xl font-semibold`}>Level {lv.number} · {lv.name}</h2>
            </div>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {visible.filter((c) => c.level_number === lv.number).map((c) => <ProgramCourseCard key={c.id} course={c} sessions={sessions.filter((s) => s.course_id === c.id && (!center || s.provider?.display_name === center))} />)}
            </div>
          </section>
        ))}
      </div>
      {!visible.length && <p className="py-12 text-center text-muted-foreground">No courses match your search.</p>}
      <section className="mt-14 border-t border-border pt-10">
        <h2 className="text-3xl font-semibold">Curiosity Compass & FACT</h2>
        <div className="mt-5 grid max-w-3xl gap-5 sm:grid-cols-2">
          <article className="overflow-hidden rounded-lg border border-border bg-card"><img src={brandImages.compass} alt="The Curiosity Compass" className="aspect-[2/1] w-full object-cover" loading="lazy" /><div className="p-5"><span className="text-xs font-semibold text-primary">Online · Assessment</span><h3 className="mt-2 text-xl font-semibold">Curiosity Compass</h3><p className="mt-3 text-sm text-muted-foreground">Discover your child’s critical thinking aptitude, disposition, and habits.</p><p className="mt-4 font-semibold">${COMPASS_PRICE_CENTS / 100} one-time</p><ClientOnly fallback={<Button variant="outline" className="mt-3 w-full" disabled>Buy Curiosity Compass</Button>}><CompassBuy /></ClientOnly></div></article>
          <article className="overflow-hidden rounded-lg border border-border bg-card"><img src={brandImages.fact} alt="Critical thinking assessment and insights" className="aspect-[2/1] w-full object-cover" loading="lazy" /><div className="p-5"><span className="text-xs font-semibold text-muted-foreground">Online · Coming Soon</span><h3 className="mt-2 text-xl font-semibold">FACT Assessment</h3><p className="mt-3 text-sm text-muted-foreground">Focus, Analyse, Construct, Test — a deeper picture of critical thinking.</p><p className="mt-4 font-semibold">Contact us for pricing</p><Button disabled className="mt-3 w-full">Available Soon</Button></div></article>
        </div>
      </section>
    </div>
  );
}

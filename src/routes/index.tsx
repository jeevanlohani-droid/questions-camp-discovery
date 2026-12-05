import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ArrowRight, Building2, GraduationCap, School, Search, Users } from "lucide-react";
import { CompassBuy } from "@/components/compass-buy";
import { ProgramCourseCard } from "@/components/program-course-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brandImages } from "@/lib/brand";
import { courseSessionsQuery, programPricesQuery } from "@/lib/course-catalogue";
import { COMPASS_PRICE_CENTS } from "@/lib/pricing";
import { ladderQuery } from "@/lib/program";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(ladderQuery),
    context.queryClient.ensureQueryData(courseSessionsQuery),
    context.queryClient.ensureQueryData(programPricesQuery),
  ]),
  head: () => ({
    meta: [
      { title: "Questions Camp — Courses for curious kids" },
      { name: "description", content: "Explore 15 critical thinking courses across five colour levels, from Curious Minds to Innovate & Lead." },
      { property: "og:title", content: "Questions Camp — Courses for curious kids" },
      { property: "og:description", content: "Explore 15 critical thinking courses across five colour levels, from Curious Minds to Innovate & Lead." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p className="p-10 text-center">Couldn't load the program. Please refresh.</p>,
  component: Index,
});

function Index() {
  const { data: { levels, courses } } = useSuspenseQuery(ladderQuery);
  const { data: sessions } = useSuspenseQuery(courseSessionsQuery);
  const [search, setSearch] = useState(Route.useSearch().q ?? "");
  const [center, setCenter] = useState("");
  const catalogueRef = useRef<HTMLElement>(null);
  const visible = courses.filter((course) =>
    (!search || `${course.title} ${course.summary}`.toLowerCase().includes(search.toLowerCase())) &&
    (!center || sessions.some((session) => session.course_id === course.id && session.provider?.display_name === center)),
  );
  const showCourses = () => catalogueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <section className="camp-hero relative isolate overflow-hidden">
        <img src={brandImages.person} alt="Curious children enthusiastically sharing ideas in class" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" />
        <div className="camp-hero-wash absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-primary">CRITICAL THINKING · REAL CURIOSITY</p>
            <h1 className="mt-4 text-5xl font-semibold leading-tight text-hero-foreground md:text-6xl">Questions Camp</h1>
            <p className="mt-5 max-w-md text-lg text-hero-foreground">A world of questions. A lifetime of possibility.</p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-hero-foreground">Five levels of questioning, reasoning, and creating — with teachers who bring curiosity to life.</p>
            <Button variant="gold" size="lg" className="mt-6" onClick={showCourses}>Explore the programs<ArrowRight aria-hidden /></Button>
            <form className="mt-8 flex max-w-lg gap-2" onSubmit={(event) => { event.preventDefault(); showCourses(); }}>
              <Input name="q" aria-label="Search classes and camps" placeholder="Question Quest, storytelling…" value={search} onChange={(event) => setSearch(event.target.value)} className="h-11 bg-card text-foreground" />
              <Button type="submit" size="lg" className="h-11 px-4"><Search className="h-4 w-4" aria-hidden />Search</Button>
            </form>
          </div>
        </div>
      </section>

      <section className="bg-secondary py-7">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <h2 className="text-2xl font-semibold">The future belongs to critical thinkers.</h2>
          <button type="button" onClick={showCourses} className="flex items-center gap-2 text-sm font-semibold text-primary">15 courses · 5 levels<ArrowRight className="h-4 w-4" aria-hidden /></button>
        </div>
      </section>

      <section className="border-b border-border bg-secondary/60 py-8" aria-labelledby="member-sign-in-heading">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="member-sign-in-heading" className="text-2xl font-semibold">Already learning or teaching with us?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose your view and sign in to continue.</p>
            </div>
            <Button asChild variant="outline"><Link to="/auth">Member Sign In<ArrowRight aria-hidden /></Link></Button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { role: "Parent / Family", description: "Children, bookings and Compass reports", icon: Users },
              { role: "Student", description: "My Curiosity Journey and progress", icon: GraduationCap },
              { role: "Teacher", description: "Classes, requests and student progress", icon: School },
              { role: "Center", description: "Teachers, branches and course sessions", icon: Building2 },
            ].map((entry) => (
              <Link key={entry.role} to="/auth" aria-label={`${entry.role} sign in`} className="group flex items-start gap-3 rounded-lg border border-border bg-card p-4 transition hover:border-primary/50">
                <entry.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <span className="flex items-center gap-1 font-semibold group-hover:text-primary">{entry.role}<ArrowRight className="size-3.5" aria-hidden /></span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{entry.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="courses" ref={catalogueRef} className="mx-auto max-w-6xl scroll-mt-28 px-4 py-10" aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="text-4xl font-semibold">Browse Courses</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">The Questions Camp Program Ladder · 15 courses, 5 levels of curiosity.</p>
        <div className="mx-auto mt-8 flex max-w-3xl flex-wrap gap-3">
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input aria-label="Search courses" placeholder="Search courses…" value={search} onChange={(event) => setSearch(event.target.value)} className="h-10 pl-9" />
          </div>
          <select aria-label="Filter by center" value={center} onChange={(event) => setCenter(event.target.value)} className="h-10 max-w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">All centers & teachers</option>
            {[...new Set(sessions.map((session) => session.provider?.display_name).filter((name): name is string => !!name))].map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>

        <div className="mt-10 space-y-12">
          {levels.filter((level) => visible.some((course) => course.level_number === level.number)).map((level) => (
            <section key={level.number} aria-labelledby={`level-${level.number}`}>
              <div className="flex items-center gap-3">
                <span className={`level-badge level-tone-${level.number}`}>L{level.number}</span>
                <h3 id={`level-${level.number}`} className={`level-heading level-tone-${level.number} text-2xl font-semibold`}>Level {level.number} · {level.name}</h3>
              </div>
              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {visible.filter((course) => course.level_number === level.number).map((course) => (
                  <ProgramCourseCard key={course.id} course={course} sessions={sessions.filter((session) => session.course_id === course.id && (!center || session.provider?.display_name === center))} />
                ))}
              </div>
            </section>
          ))}
        </div>
        {!visible.length && <p className="py-12 text-center text-muted-foreground">No courses match your search.</p>}

        <section className="mt-14 border-t border-border pt-10" aria-labelledby="assessments-heading">
          <h3 id="assessments-heading" className="text-3xl font-semibold">Curiosity Compass & FACT</h3>
          <div className="mt-5 grid max-w-3xl gap-5 sm:grid-cols-2">
            <article className="overflow-hidden rounded-lg border border-border bg-card">
              <img src={brandImages.compass} alt="The Curiosity Compass" className="aspect-[2/1] w-full object-cover" loading="lazy" />
              <div className="p-5">
                <span className="text-xs font-semibold text-primary">Online · Assessment</span>
                <h4 className="mt-2 text-xl font-semibold">Curiosity Compass</h4>
                <p className="mt-3 text-sm text-muted-foreground">Discover your child’s critical thinking aptitude, disposition, and habits.</p>
                <p className="mt-4 font-semibold">${COMPASS_PRICE_CENTS / 100} one-time</p>
                <ClientOnly fallback={<Button variant="outline" className="mt-3 w-full" disabled>Buy Curiosity Compass</Button>}><CompassBuy /></ClientOnly>
              </div>
            </article>
            <article className="overflow-hidden rounded-lg border border-border bg-card">
              <img src={brandImages.fact} alt="Critical thinking assessment and insights" className="aspect-[2/1] w-full object-cover" loading="lazy" />
              <div className="p-5">
                <span className="text-xs font-semibold text-muted-foreground">Online · Coming Soon</span>
                <h4 className="mt-2 text-xl font-semibold">FACT Assessment</h4>
                <p className="mt-3 text-sm text-muted-foreground">Focus, Analyse, Construct, Test — a deeper picture of critical thinking.</p>
                <p className="mt-4 font-semibold">Contact us for pricing</p>
                <Button disabled className="mt-3 w-full">Available Soon</Button>
              </div>
            </article>
          </div>
        </section>
      </section>
    </>
  );
}

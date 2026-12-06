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
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(ladderQuery),
      context.queryClient.ensureQueryData(courseSessionsQuery),
      context.queryClient.ensureQueryData(programPricesQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Questions Camp Learning Portal — Browse Courses" },
      {
        name: "description",
        content:
          "Explore 15 critical thinking courses across five colour levels, from Curious Minds to Innovate & Lead.",
      },
      { property: "og:title", content: "Questions Camp Learning Portal — Browse Courses" },
      { property: "og:image", content: brandImages.person },
      { name: "twitter:image", content: brandImages.person },
      {
        property: "og:description",
        content:
          "Explore 15 critical thinking courses across five colour levels, from Curious Minds to Innovate & Lead.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <p className="p-10 text-center">Couldn't load the program. Please refresh.</p>
  ),
  component: Index,
});

function Index() {
  const {
    data: { levels, courses },
  } = useSuspenseQuery(ladderQuery);
  const { data: sessions } = useSuspenseQuery(courseSessionsQuery);
  const [search, setSearch] = useState(Route.useSearch().q ?? "");
  const [center, setCenter] = useState("");
  const catalogueRef = useRef<HTMLElement>(null);
  const visible = courses.filter(
    (course) =>
      (!search ||
        `${course.title} ${course.summary}`.toLowerCase().includes(search.toLowerCase())) &&
      (!center ||
        sessions.some(
          (session) => session.course_id === course.id && session.provider?.display_name === center,
        )),
  );
  const showCourses = () =>
    catalogueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <div className="portal-public">
        <section className="portal-public-hero">
          <img
            src={brandImages.person}
            alt="Curious children sharing ideas in a Questions Camp learning session"
          />
          <h1>Welcome to Questions Camp Learning Portal</h1>
          <p>
            Your comprehensive learning platform connecting students, parents, teachers and school
            centers.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="gold" asChild>
              <Link to="/auth" search={{ mode: "signup" }}>
                Get started
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button variant="secondary" onClick={showCourses}>
              Browse courses
            </Button>
          </div>
        </section>
        <section className="border-b border-border py-5">
          <p className="portal-eyebrow">The AI age is here</p>
          <h2 className="mt-2 text-lg font-bold">The future belongs to critical thinkers.</h2>
          <p className="mt-2 text-sm leading-relaxed">
            AI can generate answers in seconds. The children who thrive won't be the ones who use it
            most — they'll be the ones who know how to <b>think</b>: question, reason, and go beyond
            what any tool produces.
          </p>
        </section>
        <section className="pt-5" aria-labelledby="member-sign-in-heading">
          <h2 id="member-sign-in-heading" className="portal-eyebrow">
            Built for everyone in education
          </h2>
          <div className="portal-role-grid">
            {[
              {
                role: "Student",
                value: "student",
                description: "My Courses · This Week · Journal · Curiosity Profile",
                icon: GraduationCap,
              },
              {
                role: "Parents",
                value: "parent",
                description: "Children · enrolment · progress · Compass reports",
                icon: Users,
              },
              {
                role: "Teachers",
                value: "teacher",
                description: "Classes · booking requests · rosters · student progress",
                icon: School,
              },
              {
                role: "Schools / Centers",
                value: "center",
                description: "Teachers · branches · course sessions",
                icon: Building2,
              },
            ].map((entry) => (
              <article key={entry.value}>
                <entry.icon className="mb-3 size-7 text-primary" aria-hidden />
                <h3 className="text-base font-bold">{entry.role}</h3>
                <p className="mt-2 min-h-14 text-xs leading-relaxed text-muted-foreground">
                  {entry.description}
                </p>
                <Button asChild size="sm" variant="secondary" className="mt-3">
                  <Link
                    to="/auth"
                    search={{ role: entry.value }}
                    aria-label={`${entry.role} sign in`}
                  >
                    {entry.value === "center"
                      ? "Center"
                      : entry.value === "parent"
                        ? "Parent"
                        : entry.role}{" "}
                    sign in
                    <ArrowRight className="size-3" />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-5">
          <div>
            <h2 className="text-base font-bold">Ready to start?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Join students, parents and educators using the Questions Camp Portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={showCourses}>
              Explore courses
            </Button>
            <Button size="sm" variant="secondary" asChild>
              <Link to="/auth" search={{ mode: "signup" }}>
                Create account
              </Link>
            </Button>
          </div>
        </section>

        <section
          id="courses"
          ref={catalogueRef}
          className="scroll-mt-24 py-8"
          aria-labelledby="courses-heading"
        >
          <h2 id="courses-heading" className="text-2xl font-bold">
            Browse Courses
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            The Questions Camp Program Ladder · 15 courses, 5 levels of curiosity.
          </p>
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap gap-3">
            <div className="relative min-w-48 flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <Input
                aria-label="Search courses"
                placeholder="Search courses…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-10 pl-9"
              />
            </div>
            <select
              aria-label="Filter by center"
              value={center}
              onChange={(event) => setCenter(event.target.value)}
              className="h-10 max-w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All centers & teachers</option>
              {[
                ...new Set(
                  sessions
                    .map((session) => session.provider?.display_name)
                    .filter((name): name is string => !!name),
                ),
              ].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="mt-8 space-y-8">
            {levels
              .filter((level) => visible.some((course) => course.level_number === level.number))
              .map((level) => (
                <section key={level.number} aria-labelledby={`level-${level.number}`}>
                  <div className="flex items-center gap-3">
                    <span className={`level-badge level-tone-${level.number}`}>
                      L{level.number}
                    </span>
                    <h3
                      id={`level-${level.number}`}
                      className={`level-heading level-tone-${level.number} text-2xl font-semibold`}
                    >
                      Level {level.number} · {level.name}
                    </h3>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {visible
                      .filter((course) => course.level_number === level.number)
                      .map((course) => (
                        <ProgramCourseCard
                          key={course.id}
                          course={course}
                          sessions={sessions.filter(
                            (session) =>
                              session.course_id === course.id &&
                              (!center || session.provider?.display_name === center),
                          )}
                        />
                      ))}
                  </div>
                </section>
              ))}
          </div>
          {!visible.length && (
            <p className="py-12 text-center text-muted-foreground">No courses match your search.</p>
          )}

          <section
            className="mt-14 border-t border-border pt-10"
            aria-labelledby="assessments-heading"
          >
            <h3 id="assessments-heading" className="text-3xl font-semibold">
              Curiosity Compass & FACT
            </h3>
            <div className="mt-5 grid max-w-3xl gap-5 sm:grid-cols-2">
              <article className="overflow-hidden rounded-lg border border-border bg-card">
                <img
                  src={brandImages.compass}
                  alt="The Curiosity Compass"
                  className="aspect-[2/1] w-full object-cover"
                  loading="lazy"
                />
                <div className="p-5">
                  <span className="text-xs font-semibold text-primary">Online · Assessment</span>
                  <h4 className="mt-2 text-xl font-semibold">Curiosity Compass</h4>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Discover your child’s critical thinking aptitude, disposition, and habits.
                  </p>
                  <p className="mt-4 font-semibold">${COMPASS_PRICE_CENTS / 100} one-time</p>
                  <ClientOnly
                    fallback={
                      <Button variant="outline" className="mt-3 w-full" disabled>
                        Buy Curiosity Compass
                      </Button>
                    }
                  >
                    <CompassBuy />
                  </ClientOnly>
                </div>
              </article>
              <article className="overflow-hidden rounded-lg border border-border bg-card">
                <img
                  src={brandImages.fact}
                  alt="Critical thinking assessment and insights"
                  className="aspect-[2/1] w-full object-cover"
                  loading="lazy"
                />
                <div className="p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Online · Coming Soon
                  </span>
                  <h4 className="mt-2 text-xl font-semibold">FACT Assessment</h4>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Focus, Analyse, Construct, Test — a deeper picture of critical thinking.
                  </p>
                  <p className="mt-4 font-semibold">Contact us for pricing</p>
                  <Button disabled className="mt-3 w-full">
                    Available Soon
                  </Button>
                </div>
              </article>
            </div>
          </section>
        </section>
      </div>
    </>
  );
}

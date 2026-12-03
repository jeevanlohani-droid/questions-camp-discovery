import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ladderQuery } from "@/lib/program";
import { formatDates, formatPrice } from "@/lib/marketplace";

const sessionsQuery = queryOptions({
  queryKey: ["listings", "by-course"],
  queryFn: async () => {
    const { data, error } = await supabase.from("listings")
      .select("id, title, course_id, start_date, end_date, price_cents, price_unit, location, provider:profiles!listings_provider_id_fkey(display_name)")
      .eq("status", "published").not("course_id", "is", null).order("start_date", { ascending: true, nullsFirst: false });
    if (error) throw error;
    return (data ?? []) as unknown as { id: string; title: string; course_id: string; start_date: string | null; end_date: string | null; price_cents: number | null; price_unit: string; location: string | null; provider: { display_name: string } | null }[];
  },
});

export const Route = createFileRoute("/listings/")({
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
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">The Program Ladder</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Five colour levels, three courses each. Pick a course to see sessions offered by teachers and centers near you.</p>
      <div className="mt-10 space-y-12">
        {levels.map((lv) => (
          <section key={lv.number} aria-labelledby={`level-${lv.number}`}>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-semibold text-primary-foreground" style={{ backgroundColor: lv.color }}>L{lv.number}</span>
              <h2 id={`level-${lv.number}`} className="text-2xl font-semibold" style={{ color: lv.color }}>Level {lv.number} · {lv.name}</h2>
            </div>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {courses.filter((c) => c.level_number === lv.number).map((c) => {
                const s = sessions.filter((x) => x.course_id === c.id);
                return (
                  <article key={c.id} className="flex flex-col rounded-xl border border-border border-t-4 bg-card p-5" style={{ borderTopColor: c.level_color }}>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Course {(c.level_number - 1) * 3 + c.position} of 15</p>
                    <h3 className="mt-1 text-xl font-semibold">{c.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
                    <div className="mt-4 border-t border-border pt-3 text-sm">
                      {s.length === 0 ? (
                        <p className="text-muted-foreground">No sessions scheduled yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {s.map((x) => (
                            <li key={x.id}>
                              <Link to="/listings/$id" params={{ id: x.id }} className="font-medium hover:underline" style={{ color: c.level_color }}>{x.provider?.display_name ?? x.title}</Link>
                              <p className="text-muted-foreground">{formatDates(x.start_date, x.end_date)} · {formatPrice(x.price_cents, x.price_unit)}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

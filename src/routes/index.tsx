import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, Sparkles, School, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListingCard } from "@/components/listing-card";
import { listingsQuery } from "@/lib/marketplace";

const featured = listingsQuery({});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QuestionsCamp Marketplace — Classes & camps for curious kids" },
      { name: "description", content: "Families discover classes and camps; teachers and centers list them and manage requests." },
      { property: "og:title", content: "QuestionsCamp Marketplace" },
      { property: "og:description", content: "Families discover classes and camps; teachers and centers list them and manage requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(featured),
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery(featured);
  const navigate = useNavigate();
  return (
    <>
      <section className="bg-hero text-hero-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground"><Sparkles className="h-4 w-4" aria-hidden /> Now open for families & educators</p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight md:text-6xl">Where curious kids find their next big question.</h1>
            <p className="mt-5 max-w-xl text-lg opacity-85">Browse classes and camps from independent teachers and learning centers, then request a spot in a minute.</p>
            <form
              className="mt-8 flex max-w-lg gap-2"
              onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q") ?? ""); navigate({ to: "/listings", search: q ? { q } : {} }); }}
            >
              <Input name="q" aria-label="Search classes and camps" placeholder="Robotics, art, Spanish…" className="h-11 bg-card text-foreground" />
              <Button type="submit" size="lg" className="h-11 bg-accent text-accent-foreground hover:bg-accent/90"><Search className="h-4 w-4" aria-hidden />Search</Button>
            </form>
          </div>
          <div className="grid gap-4">
            <div className="rounded-xl bg-hero-foreground/10 p-5">
              <HeartHandshake className="h-6 w-6 text-accent" aria-hidden />
              <h2 className="mt-2 text-xl font-semibold">For families</h2>
              <p className="mt-1 text-sm opacity-80">Find the right fit by age, topic and format. Track every request in one place.</p>
            </div>
            <div className="rounded-xl bg-hero-foreground/10 p-5">
              <School className="h-6 w-6 text-accent" aria-hidden />
              <h2 className="mt-2 text-xl font-semibold">For teachers & centers</h2>
              <p className="mt-1 text-sm opacity-80">List your programs for free and accept or decline requests from your dashboard.</p>
              <Button asChild size="sm" className="mt-3 bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/manage/new">List a class or camp</Link></Button>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold">Latest listings</h2>
          <Link to="/listings" className="text-sm font-medium text-primary hover:underline">See the program ladder</Link>
        </div>
        {data.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-border p-10 text-center">
            <p className="text-lg font-medium">No listings yet — be the first.</p>
            <p className="mt-1 text-muted-foreground">Teachers and centers can publish a class or camp in a couple of minutes.</p>
            <Button asChild className="mt-4"><Link to="/manage/new">Create a listing</Link></Button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.slice(0, 6).map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        )}
      </section>
    </>
  );
}

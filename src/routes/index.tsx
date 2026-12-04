import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListingCard } from "@/components/listing-card";
import { listingsQuery } from "@/lib/marketplace";
import { brandImages } from "@/lib/brand";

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
      <section className="camp-hero relative isolate overflow-hidden">
        <img src={brandImages.person} alt="Curious children enthusiastically sharing ideas in class" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" />
        <div className="camp-hero-wash absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-primary">CRITICAL THINKING · REAL CURIOSITY</p>
            <h1 className="mt-4 text-5xl font-semibold leading-tight text-hero-foreground md:text-6xl">Questions Camp</h1>
            <p className="mt-5 max-w-md text-lg text-hero-foreground">A world of questions. A lifetime of possibility.</p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-hero-foreground">Five levels of questioning, reasoning, and creating — with teachers who bring curiosity to life.</p>
            <Button asChild variant="gold" size="lg" className="mt-6"><Link to="/listings">Explore the programs<ArrowRight aria-hidden /></Link></Button>
            <form
              className="mt-8 flex max-w-lg gap-2"
              onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q") ?? ""); navigate({ to: "/listings", search: q ? { q } : {} }); }}
            >
              <Input name="q" aria-label="Search classes and camps" placeholder="Question Quest, storytelling…" className="h-11 bg-card text-foreground" />
               <Button type="submit" size="lg" className="h-11 px-4"><Search className="h-4 w-4" aria-hidden />Search</Button>
            </form>
          </div>
        </div>
      </section>
      <section className="bg-secondary py-7"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4"><h2 className="text-2xl font-semibold">The future belongs to critical thinkers.</h2><Link to="/listings" className="flex items-center gap-2 text-sm font-semibold text-primary">15 courses · 5 levels<ArrowRight className="h-4 w-4" aria-hidden /></Link></div></section>
      <section className="mx-auto max-w-6xl px-4 py-10">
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

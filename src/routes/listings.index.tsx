import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listing-card";
import { CATEGORIES, FORMATS, listingsQuery } from "@/lib/marketplace";

type Search = { q?: string; category?: string; format?: string };

export const Route = createFileRoute("/listings/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    for (const k of ["q", "category", "format"] as const) {
      const v = s[k];
      if (typeof v === "string" && v) out[k] = v;
    }
    return out;
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listingsQuery(deps)),
  head: () => ({
    meta: [
      { title: "Browse classes & camps — QuestionsCamp Marketplace" },
      { name: "description", content: "Search classes and camps by topic, age and format." },
      { property: "og:title", content: "Browse classes & camps — QuestionsCamp" },
      { property: "og:description", content: "Search classes and camps by topic, age and format." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <p className="p-10 text-center">Couldn't load listings. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Not found.</p>,
  component: Browse,
});

const selectCls = "h-10 rounded-md border border-input bg-card px-3 text-sm";

function Browse() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(listingsQuery(search));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Browse classes & camps</h1>
      <form
        key={JSON.stringify(search)}
        className="mt-6 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const next: Search = {};
          for (const k of ["q", "category", "format"] as const) { const v = String(fd.get(k) ?? "").trim(); if (v) next[k] = v; }
          navigate({ search: next });
        }}
      >
        <Input name="q" aria-label="Search" defaultValue={search.q ?? ""} placeholder="Search by topic or place" className="h-10" />
        <select name="category" aria-label="Category" className={selectCls} defaultValue={search.category ?? ""}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select name="format" aria-label="Format" className={selectCls} defaultValue={search.format ?? ""}>
          <option value="">Any format</option>
          {FORMATS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <Button type="submit" className="h-10">Apply</Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">{data.length} {data.length === 1 ? "listing" : "listings"}</p>
      {data.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">No listings match yet. Try a broader search.</div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map((l) => <ListingCard key={l.id} listing={l} />)}</div>
      )}
    </div>
  );
}

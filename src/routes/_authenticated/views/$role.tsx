import { createFileRoute, notFound } from "@tanstack/react-router";

const VIEWS: Record<string, { title: string; items: string[] }> = {
  teacher: { title: "Teacher dashboard", items: ["Your sessions on the ladder", "Class rosters", "Record course completions"] },
  center: { title: "Center dashboard", items: ["Your teachers", "Sessions across all levels", "Enrolment overview"] },
  admin: { title: "Admin dashboard", items: ["Program ladder management", "Users and roles", "Platform activity"] },
};

export const Route = createFileRoute("/_authenticated/views/$role")({
  beforeLoad: ({ params }) => { if (!VIEWS[params.role]) throw notFound(); },
  head: ({ params }) => ({
    meta: [
      { title: `${VIEWS[params.role]?.title ?? "Dashboard"} — QuestionsCamp` },
      { name: "description", content: "Preview of an upcoming QuestionsCamp dashboard." },
      { property: "og:title", content: "QuestionsCamp dashboard preview" },
      { property: "og:description", content: "Preview of an upcoming QuestionsCamp dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  notFoundComponent: () => <p className="p-10 text-center">Unknown view.</p>,
  component: RoleView,
});

function RoleView() {
  const { role } = Route.useParams();
  const v = VIEWS[role];
  if (!v) return null;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">Preview</p>
      <h1 className="mt-1 text-4xl font-semibold">{v.title}</h1>
      <p className="mt-2 text-muted-foreground">This view is coming next. Here's what it will include:</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {v.items.map((i) => (
          <div key={i} className="rounded-xl border border-dashed border-border bg-card p-5">
            <p className="font-medium">{i}</p>
            <p className="mt-1 text-sm text-muted-foreground">Coming soon</p>
          </div>
        ))}
      </div>
    </div>
  );
}

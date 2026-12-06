import { createFileRoute, notFound } from "@tanstack/react-router";
import { FamilyDashboard } from "@/components/family-dashboard";
import { isParentSection } from "@/lib/portal-navigation";
const labels = {
  children: "Children's progress",
  athome: "At-home activities",
  requests: "Enrolments & requests",
  settings: "Family settings",
};
export const Route = createFileRoute("/_authenticated/parent/$section")({
  beforeLoad: ({ params }) => {
    if (!isParentSection(params.section)) throw notFound();
  },
  head: ({ params }) => {
    const title = isParentSection(params.section) ? labels[params.section] : "Family workspace";
    return {
      meta: [
        { title: `${title} — Questions Camp` },
        { name: "description", content: `${title} in your Questions Camp family account.` },
        { property: "og:title", content: `${title} — Questions Camp` },
        {
          property: "og:description",
          content: `Your children's learning and support with Questions Camp.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  const { section } = Route.useParams();
  return isParentSection(section) ? <FamilyDashboard userId={user.id} section={section} /> : null;
}

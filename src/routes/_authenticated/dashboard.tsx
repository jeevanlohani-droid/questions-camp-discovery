import { createFileRoute } from "@tanstack/react-router";
import { FamilyDashboard } from "@/components/family-dashboard";
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Family home — Questions Camp Learning Portal" },
      {
        name: "description",
        content: "Your children's Questions Camp learning, progress and enrolments.",
      },
      { property: "og:title", content: "Family home — Questions Camp Learning Portal" },
      {
        property: "og:description",
        content: "All your children's curiosity journeys in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return <FamilyDashboard userId={user.id} />;
}

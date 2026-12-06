import { createFileRoute } from "@tanstack/react-router";
import { RoleDashboard } from "@/components/role-dashboard";
export const Route = createFileRoute("/_authenticated/views/$role/")({
  head: ({ params }) => ({
    meta: [
      {
        title: `${params.role === "admin" ? "Action center" : "Learning center dashboard"} — Questions Camp`,
      },
      { name: "description", content: `Your Questions Camp ${params.role} overview and actions.` },
      {
        property: "og:title",
        content: `${params.role === "admin" ? "Action center" : "Learning center dashboard"} — Questions Camp`,
      },
      {
        property: "og:description",
        content: `Real classes, requests and account activity for your Questions Camp ${params.role} workspace.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { role } = Route.useParams();
  const { user } = Route.useRouteContext();
  return role === "center" || role === "admin" ? (
    <RoleDashboard userId={user.id} role={role} />
  ) : null;
}

import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { RoleDashboard } from "@/components/role-dashboard";
import { roleDataQuery, type Role } from "@/lib/role-data";
import { ladderQuery } from "@/lib/program";
function isRole(s: string): s is Role {
  return s === "teacher" || s === "center" || s === "admin";
}
export const Route = createFileRoute("/_authenticated/views/$role")({
  beforeLoad: ({ params }) => {
    if (!isRole(params.role)) throw notFound();
    if (params.role === "teacher") throw redirect({ to: "/teacher" });
  },
  loader: async ({ context, params }) => {
    if (!isRole(params.role)) throw notFound();
    await Promise.all([
      context.queryClient.ensureQueryData(roleDataQuery(context.user.id, params.role)),
      context.queryClient.ensureQueryData(ladderQuery),
    ]);
  },
  head: ({ params }) => ({
    meta: [
      { title: `${params.role} dashboard — QuestionsCamp` },
      { name: "description", content: `Manage QuestionsCamp ${params.role} activity.` },
      { property: "og:title", content: `QuestionsCamp ${params.role} dashboard` },
      { property: "og:description", content: `Manage QuestionsCamp ${params.role} activity.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => (
    <p className="p-10" role="alert">
      Could not load the dashboard. Please refresh.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">Unknown view.</p>,
  component: RoleView,
});
function RoleView() {
  const { role } = Route.useParams();
  const { user } = Route.useRouteContext();
  if (!isRole(role)) return null;
  return <RoleDashboard userId={user.id} role={role} />;
}

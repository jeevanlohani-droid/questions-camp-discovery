import { createFileRoute, notFound } from "@tanstack/react-router";
import { RoleDashboard } from "@/components/role-dashboard";
import { roleDataQuery } from "@/lib/role-data";
import { ladderQuery } from "@/lib/program";
import { isWorkspaceSection, sectionLabels } from "@/lib/portal-navigation";
import { workspacePaymentsQuery } from "@/components/workspace-sections";
import { centerOperationsQuery } from "@/lib/center-operations";
import { classroomQuery } from "@/lib/classroom";
export const Route = createFileRoute("/_authenticated/views/$role/$section")({
  beforeLoad: ({ params }) => {
    if (!isWorkspaceSection(params.role, params.section)) throw notFound();
  },
  loader: async ({ context, params }) => {
    if (params.role !== "center" && params.role !== "admin") throw notFound();
    await Promise.all([
      context.queryClient.ensureQueryData(roleDataQuery(context.user.id, params.role)),
      context.queryClient.ensureQueryData(ladderQuery),
      context.queryClient.ensureQueryData(centerOperationsQuery(context.user.id)),
      context.queryClient.ensureQueryData(classroomQuery(context.user.id)),
      ...(params.section === "billing"
        ? [
            context.queryClient.ensureQueryData(
              workspacePaymentsQuery(context.user.id, params.role),
            ),
          ]
        : []),
    ]);
  },
  head: ({ params }) => {
    const label = isWorkspaceSection(params.role, params.section)
      ? sectionLabels[params.section]
      : "Workspace";
    return {
      meta: [
        { title: `${label} — Questions Camp ${params.role}` },
        {
          name: "description",
          content: `${label} in your Questions Camp ${params.role} workspace.`,
        },
        { property: "og:title", content: `${label} — Questions Camp ${params.role}` },
        {
          property: "og:description",
          content: `Manage ${label.toLowerCase()} with your existing Questions Camp access.`,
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
  const { role, section } = Route.useParams();
  if ((role !== "admin" && role !== "center") || !isWorkspaceSection(role, section)) return null;
  return <RoleDashboard userId={user.id} role={role} section={section} />;
}

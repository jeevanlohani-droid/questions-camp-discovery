import { createFileRoute } from "@tanstack/react-router";
import { RoleDashboard } from "@/components/role-dashboard";
import { TeacherNavigation } from "@/components/teacher-onboarding";
import { ladderQuery } from "@/lib/program";
export const Route = createFileRoute("/_authenticated/teacher/classes")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(ladderQuery);
  },
  head: () => ({
    meta: [
      { title: "My classes — Questions Camp teacher" },
      {
        name: "description",
        content: "Manage your Questions Camp classes, booking requests and student progress.",
      },
      { property: "og:title", content: "My classes — Questions Camp teacher" },
      {
        property: "og:description",
        content: "Assigned classes, enrolled rosters and authorized course completions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return (
    <>
      <div className="portal-page mx-auto pb-0">
        <TeacherNavigation />
      </div>
      <RoleDashboard userId={user.id} role="teacher" />
    </>
  );
}

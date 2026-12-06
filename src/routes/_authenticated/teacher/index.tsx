import { createFileRoute } from "@tanstack/react-router";
import { TeacherHome } from "@/components/teacher-onboarding";
export const Route = createFileRoute("/_authenticated/teacher/")({
  head: () => ({
    meta: [
      { title: "My teacher page — Questions Camp" },
      {
        name: "description",
        content: "Your Questions Camp teacher profile, schedule and certification.",
      },
      { property: "og:title", content: "My teacher page — Questions Camp" },
      {
        property: "og:description",
        content: "Teacher onboarding, scheduled classes and facilitator learning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return <TeacherHome userId={user.id} />;
}

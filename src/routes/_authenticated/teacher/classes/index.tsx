import { createFileRoute } from "@tanstack/react-router";
import { TeacherClasses } from "@/components/teacher-workspace";
export const Route = createFileRoute("/_authenticated/teacher/classes/")({
  head: () => ({
    meta: [
      { title: "My Classes — Questions Camp Learning Portal" },
      {
        name: "description",
        content: "Open your Questions Camp classes, schedules and enrolled student rosters.",
      },
      { property: "og:title", content: "My Classes — Questions Camp Learning Portal" },
      { property: "og:description", content: "Your assigned Questions Camp classes in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return <TeacherClasses userId={user.id} />;
}

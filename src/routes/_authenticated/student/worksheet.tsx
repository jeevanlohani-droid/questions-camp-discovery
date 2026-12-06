import { createFileRoute } from "@tanstack/react-router";
import { StudentLearningView } from "@/components/student-learning-views";
export const Route = createFileRoute("/_authenticated/student/worksheet")({
  validateSearch: (search: Record<string, unknown>): { enrollment?: string } =>
    typeof search["enrollment"] === "string" ? { enrollment: search["enrollment"] } : {},
  head: () => ({
    meta: [
      { title: "My Worksheet — Questions Camp" },
      {
        name: "description",
        content: "Your Questions Camp student learning, activities, and saved curiosity progress.",
      },
      { property: "og:title", content: "My Worksheet — Questions Camp" },
      {
        property: "og:description",
        content: "Your Questions Camp student learning, activities, and saved curiosity progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudentPage,
});
function StudentPage() {
  const { user } = Route.useRouteContext();
  const { enrollment } = Route.useSearch();
  return (
    <StudentLearningView
      userId={user.id}
      view="worksheet"
      {...(enrollment ? { enrollmentId: enrollment } : {})}
    />
  );
}

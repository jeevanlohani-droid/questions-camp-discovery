import { createFileRoute } from "@tanstack/react-router";
import { StudentLearningView } from "@/components/student-learning-views";
export const Route = createFileRoute("/_authenticated/student/profile")({
  validateSearch: (search: Record<string, unknown>): { enrollment?: string } =>
    typeof search["enrollment"] === "string" ? { enrollment: search["enrollment"] } : {},
  head: () => ({
    meta: [
      { title: "My Curiosity Profile — Questions Camp" },
      {
        name: "description",
        content: "Your Questions Camp student learning, activities, and saved curiosity progress.",
      },
      { property: "og:title", content: "My Curiosity Profile — Questions Camp" },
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
      view="profile"
      {...(enrollment ? { enrollmentId: enrollment } : {})}
    />
  );
}

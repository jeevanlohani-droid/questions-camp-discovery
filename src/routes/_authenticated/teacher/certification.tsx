import { createFileRoute } from "@tanstack/react-router";
import { TeacherCertification } from "@/components/teacher-onboarding";
export const Route = createFileRoute("/_authenticated/teacher/certification")({
  head: () => ({
    meta: [
      { title: "Facilitator certification — Questions Camp" },
      {
        name: "description",
        content: "Complete the Questions Camp facilitator training pathway and knowledge checks.",
      },
      { property: "og:title", content: "Facilitator certification — Questions Camp" },
      {
        property: "og:description",
        content: "Three training courses, saved quizzes and earned completion certificates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  return <TeacherCertification userId={user.id} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { TeacherClassPage, teacherClassLessonsQuery } from "@/components/teacher-workspace";
import { ladderQuery } from "@/lib/program";
import { classroomQuery } from "@/lib/classroom";

export const Route = createFileRoute("/_authenticated/teacher/classes/$id")({
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(ladderQuery),
      context.queryClient.ensureQueryData(classroomQuery(context.user.id)),
      context.queryClient.ensureQueryData(teacherClassLessonsQuery(context.user.id, params.id)),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Class page — Questions Camp teacher" },
      {
        name: "description",
        content:
          "Your assigned Questions Camp class, schedule, student roster and teaching materials.",
      },
      { property: "og:title", content: "Class page — Questions Camp teacher" },
      {
        property: "og:description",
        content: "Run your Questions Camp class and review enrolled student progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { user } = Route.useRouteContext();
  const { id } = Route.useParams();
  return <TeacherClassPage userId={user.id} id={id} />;
}

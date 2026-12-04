import { createFileRoute } from "@tanstack/react-router";
import { StudentJourney } from "@/components/student-journey";
import { studentJourneyQuery } from "@/lib/role-data";
import { ladderQuery } from "@/lib/program";
export const Route = createFileRoute("/_authenticated/children/$id")({
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(studentJourneyQuery(params.id)),
      context.queryClient.ensureQueryData(ladderQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Child Curiosity Journey — QuestionsCamp" },
      { name: "description", content: "Read-only course progress for a QuestionsCamp learner." },
      { property: "og:title", content: "Child Curiosity Journey — QuestionsCamp" },
      {
        property: "og:description",
        content: "Read-only course progress for a QuestionsCamp learner.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => (
    <p className="p-10" role="alert">
      Could not load this journey. Please refresh.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">Journey not found.</p>,
  component: ChildJourney,
});
function ChildJourney() {
  const { id } = Route.useParams();
  return <StudentJourney id={id} readOnly />;
}

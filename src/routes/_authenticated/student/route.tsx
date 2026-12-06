import { createFileRoute, Outlet } from "@tanstack/react-router";
import { studentLearningQuery } from "@/lib/student-learning";
export const Route = createFileRoute("/_authenticated/student")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(studentLearningQuery(context.user.id)),
  errorComponent: () => (
    <p className="portal-page" role="alert">
      Your learning home couldn't load. Please refresh or use Back.
    </p>
  ),
  notFoundComponent: () => <p className="portal-page">This learning page is not available.</p>,
  component: () => <Outlet />,
});

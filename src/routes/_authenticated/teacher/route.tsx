import { createFileRoute, Outlet } from "@tanstack/react-router";
import { teacherTrainingQuery } from "@/lib/teacher-training";
export const Route = createFileRoute("/_authenticated/teacher")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(teacherTrainingQuery(context.user.id));
  },
  component: Outlet,
});

import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { StudentJourney } from "@/components/student-journey";
import { Button } from "@/components/ui/button";
import { studentsQuery, studentJourneyQuery } from "@/lib/role-data";
import { ladderQuery } from "@/lib/program";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/journey")({
  loader: async ({ context }) => {
    const students = await context.queryClient.ensureQueryData(studentsQuery(context.user.id));
    await context.queryClient.ensureQueryData(ladderQuery);
    const s = students[0];
    if (s) await context.queryClient.ensureQueryData(studentJourneyQuery(s.id));
  },
  head: () => ({
    meta: [
      { title: "My Curiosity Journey — QuestionsCamp" },
      {
        name: "description",
        content: "Track your saved progress through the 15-course QuestionsCamp ladder.",
      },
      { property: "og:title", content: "My Curiosity Journey — QuestionsCamp" },
      {
        property: "og:description",
        content: "Track your saved progress through the 15-course ladder.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => (
    <p className="p-10" role="alert">
      Could not load your journey. Please refresh.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">Journey not found.</p>,
  component: Journey,
});
function Journey() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(studentsQuery(user.id));
  const qc = useQueryClient();
  const start = useMutation({
    mutationFn: async () => {
      const r = await supabase.rpc("start_my_journey");
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const student = data[0];
  return student ? (
    <StudentJourney id={student.id} />
  ) : (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-4xl font-semibold">My Curiosity Journey</h1>
      <Button className="mt-6" onClick={() => start.mutate()} disabled={start.isPending}>
        Start my journey
      </Button>
    </div>
  );
}

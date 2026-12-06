import { useEffect } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CompassReport } from "@/components/compass-report";
import { supabase } from "@/integrations/supabase/client";
import { asRespondent, compassStudentQuery } from "@/lib/compass";
import { ladderQuery } from "@/lib/program";

const resultQuery = (id: string) =>
  queryOptions({
    queryKey: ["compass-result", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("compass_results").select("student_record_id").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

export const Route = createFileRoute("/_authenticated/compass/$resultId")({
  loader: async ({ context, params }) => {
    const r = await context.queryClient.ensureQueryData(resultQuery(params.resultId));
    await Promise.all([context.queryClient.ensureQueryData(compassStudentQuery(r.student_record_id)), context.queryClient.ensureQueryData(ladderQuery)]);
  },
  head: () => ({
    meta: [
      { title: "Curiosity Compass Report — QuestionsCamp" },
      { name: "description", content: "Your child's Curiosity Compass profile and Curiosity Map." },
      { property: "og:title", content: "Curiosity Compass Report — QuestionsCamp" },
      { property: "og:description", content: "Curiosity profile across seven dimensions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => <p className="p-10" role="alert">Could not load this report. Please refresh.</p>,
  notFoundComponent: () => <p className="p-10">This report isn't available to your account.</p>,
  component: ReportPage,
});

function ReportPage() {
  const { resultId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { data: r } = useSuspenseQuery(resultQuery(resultId));
  const { data } = useSuspenseQuery(compassStudentQuery(r.student_record_id));
  // Child-data access audit: each opened report is logged (who, which child, when).
  useEffect(() => { void supabase.rpc("record_child_access", { _student: r.student_record_id, _action: "read" }).then(() => undefined); }, [r.student_record_id, resultId]);
  const result = data.results.find((x) => x.id === resultId);
  if (!data.student || !result) return <p className="p-10">This report isn't available to your account.</p>;
  const audience = data.student.parent_id === user.id ? "parent" : data.student.user_id === user.id ? "student" : "teacher";
  const resp = asRespondent(result.respondent);
  const canRetake = resp === "parent" ? audience === "parent" : audience !== "teacher";
  const other = [...data.results].reverse().find((x) => asRespondent(x.respondent) !== resp);
  if (audience === "teacher" && !data.enrolled) return <p className="p-10">Instructor reports are available only within an enrolled course.</p>;
  return <CompassReport studentId={data.student.id} name={data.student.name} result={result} history={data.results} enrolled={data.enrolled} canRetake={canRetake} audience={audience} other={other} access={data.access[resp]} viewerId={user.id} />;
}

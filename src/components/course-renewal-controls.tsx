import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function CourseRenewalControls({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["course-payments", userId], queryFn: async () => {
    const r = await supabase.from("payments").select("id,locked_monthly_cents,months,status,auto_progression,progression_note,request:booking_requests(child_name,listing:listings(title))").eq("user_id", userId).eq("kind", "course").eq("environment", "sandbox").not("locked_monthly_cents", "is", null).order("created_at", { ascending: false }).limit(100);
    if (r.error) throw r.error;
    return r.data;
  } });
  const stop = useMutation({ mutationFn: async (id: string) => {
    const r = await supabase.rpc("stop_course_progression", { _payment_id: id });
    if (r.error) throw r.error;
  }, onSuccess: () => { qc.invalidateQueries({ queryKey: ["course-payments"] }); toast.success("Next course cancelled. Your current course and its price are unchanged."); }, onError: (e: Error) => toast.error(e.message) });
  if (!data?.length) return null;
  return <section className="mb-6 space-y-3"><h2 className="text-xl font-semibold">Course payments</h2>{data.map((p) => <article key={p.id} className="border-b border-border py-3">
    <p className="font-medium">{p.request?.listing?.title ?? "Course"} · {p.request?.child_name}</p>
    <p className="text-sm text-muted-foreground">${(p.locked_monthly_cents ?? 0) / 100}/month · {p.months} months · price locked for this course</p>
    {p.auto_progression && !["canceled", "failed", "expired"].includes(p.status) ? <><p className="my-2 text-sm">The next course starts automatically at its then-current price, with the same provider and modality. Unavailable courses pause without charging.</p><Button variant="outline" size="sm" disabled={stop.isPending} onClick={() => stop.mutate(p.id)}>Cancel next course</Button></> : <p className="text-sm text-muted-foreground">Next-course auto-enrolment is off</p>}
    {p.progression_note && <p className="mt-2 text-sm">{p.progression_note}</p>}
  </article>)}</section>;
}
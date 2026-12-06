import { CompassSummary } from "@/components/compass-summary";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { studentsQuery } from "@/lib/role-data";
import { computeJourney, ladderQuery } from "@/lib/program";
export function FamilyPanel({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const children = useQuery(studentsQuery(userId, true));
  const ladder = useQuery(ladderQuery);
  const details = useQuery({
    queryKey: ["family-progress", userId],
    queryFn: async () => {
      const [c, b] = await Promise.all([
        supabase
          .from("student_course_completions")
          .select("student_record_id,course_id")
          .order("completed_at")
          .limit(1500),
        supabase
          .from("booking_requests")
          .select("*,listing:listings(title,course_id)")
          .eq("family_id", userId)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (c.error) throw c.error;
      if (b.error) throw b.error;
      return { completions: c.data ?? [], requests: b.data ?? [] };
    },
  });
  const add = useMutation({
    mutationFn: async (v: { name: string; age: number | null }) => {
      const r = await supabase.from("student_records").insert({ ...v, parent_id: userId });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      toast.success("Child added");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section className="mt-4">
      <h2 className="portal-eyebrow mb-3">Your children</h2>
      <details className="mb-4 border-b border-border pb-3">
        <summary className="cursor-pointer text-sm font-bold text-primary">Add a child</summary>
        <form
          className="my-5 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const age = String(f.get("age") ?? "");
            add.mutate({ name: String(f.get("name") ?? "").trim(), age: age ? Number(age) : null });
            e.currentTarget.reset();
          }}
        >
          <div>
            <Label htmlFor="new-child-name">Child's name</Label>
            <Input id="new-child-name" name="name" required maxLength={80} />
          </div>
          <div className="w-24">
            <Label htmlFor="new-child-age">Age</Label>
            <Input id="new-child-age" name="age" type="number" min={0} max={99} />
          </div>
          <Button disabled={add.isPending}>Add child</Button>
        </form>
      </details>
      {(children.error || details.error) && (
        <p role="alert">Could not load children. Please refresh.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {children.data?.map((s) => {
          const done = new Set(
            details.data?.completions
              .filter((c) => c.student_record_id === s.id)
              .map((c) => c.course_id),
          );
          const j = ladder.data
            ? computeJourney(ladder.data.levels, ladder.data.courses, done)
            : null;
          const requests = details.data?.requests.filter((b) => b.student_record_id === s.id) ?? [];
          const active = requests.filter(
            (b) => b.status === "accepted" && !done.has(b.listing?.course_id ?? ""),
          );
          return (
            <article key={s.id} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="portal-avatar">{s.name.slice(0, 1)}</div>
                <div>
                  <h3 className="text-lg font-bold">{s.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {s.age == null ? "Questions Camp learner" : `Age ${s.age}`}
                  </p>
                </div>
              </div>
              <p className="mt-1 text-primary">
                {j?.current
                  ? `Level ${j.current.level.number} · ${j.current.level.name}`
                  : j
                    ? "All levels complete"
                    : "Loading…"}
              </p>
              <p className="mt-2 text-sm">{j?.totalDone ?? 0} of {j?.totalCourses ?? 0} completed</p>
              <h4 className="mt-4 font-medium">Courses in progress</h4>
              {active.length ? (
                active.map((b) => (
                  <p key={b.id} className="text-sm text-muted-foreground">
                    {b.listing?.title}
                  </p>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No active classes</p>
              )}
              <div className="my-4 space-y-2">
                {requests.map((b) => (
                  <p key={b.id} className="flex justify-between gap-2 text-sm">
                    <span>{b.listing?.title}</span>
                    <span className="capitalize font-medium">{b.status}</span>
                  </p>
                ))}
              </div>
              <div className="mb-3">
                <CompassSummary studentId={s.id} canTake />
              </div>
              <Button variant="outline" asChild>
                <Link to="/children/$id" params={{ id: s.id }}>
                  View progress
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
      {children.data?.length === 0 && (
        <p className="py-6 text-muted-foreground">No children added yet.</p>
      )}
    </section>
  );
}

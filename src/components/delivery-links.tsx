import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { launchDelivery } from "@/lib/eth.functions";
import { DELIVERY_ROLES, ROLE_LABELS, type DeliveryRole } from "@/lib/eth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const linksQuery = (lessonId: string) =>
  queryOptions({
    queryKey: ["delivery-links", lessonId],
    queryFn: async () => {
      const r = await supabase.from("delivery_links").select("id,role,label,delivery_system,launch_mode,external_ref").eq("lesson_id", lessonId).order("created_at");
      if (r.error) throw r.error;
      return r.data;
    },
  });

const resultsQuery = (lessonId: string, studentId: string) =>
  queryOptions({
    queryKey: ["moodle-results", lessonId, studentId],
    queryFn: async () => {
      const r = await supabase.from("moodle_activity_results").select("id,external_ref,grade,max_grade,completed_at,received_at").eq("lesson_id", lessonId).eq("student_record_id", studentId).order("received_at", { ascending: false }).limit(20);
      if (r.error) throw r.error;
      return r.data;
    },
  });

/** Week links into the delivery layer (Moodle/ETH) plus any results Moodle sent back. */
export function DeliveryLinks({ lessonId, studentRecordId }: { lessonId: string; studentRecordId?: string }) {
  const links = useQuery(linksQuery(lessonId));
  const results = useQuery({ ...resultsQuery(lessonId, studentRecordId ?? ""), enabled: !!studentRecordId });
  const launch = useServerFn(launchDelivery);
  const open = useMutation({
    mutationFn: (linkId: string) => launch({ data: { linkId } }),
    onSuccess: (r) => (r.ok ? window.open(r.url, "_blank", "noopener") : toast.error(r.reason)),
    onError: () => toast.error("The link could not be opened."),
  });
  if (!links.data?.length && !results.data?.length) return null;
  return (
    <section aria-label="Class links" className="my-4 rounded-lg border border-border bg-card p-4">
      <h4 className="mb-2 font-bold">Class links</h4>
      <ul className="space-y-2">
        {links.data?.map((l) => (
          <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <span className="min-w-0">
              <b>{l.label}</b>
              <span className="block text-xs text-muted-foreground">{ROLE_LABELS[l.role as DeliveryRole] ?? l.role} · {l.delivery_system === "eth" ? "ETH" : "Moodle"}</span>
            </span>
            <Button size="sm" variant="outline" className="shrink-0" disabled={open.isPending} onClick={() => open.mutate(l.id)}>
              <ExternalLink className="size-4" /> Open
            </Button>
          </li>
        ))}
      </ul>
      {!!results.data?.length && (
        <div className="mt-3 border-t border-border pt-3">
          <h5 className="text-sm font-bold">Results from Moodle</h5>
          <ul className="text-sm">
            {results.data.map((r) => (
              <li key={r.id}>{r.external_ref}: {r.grade ?? "—"}{r.max_grade ? ` / ${r.max_grade}` : ""} · {new Date(r.completed_at ?? r.received_at).toLocaleDateString()}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Admin: attach Moodle/ETH links to a course week. */
export function AdminDeliveryLinks() {
  const qc = useQueryClient();
  const [lessonId, setLessonId] = useState("");
  const lessons = useQuery({
    queryKey: ["admin-delivery-lessons"],
    queryFn: async () => {
      const r = await supabase.from("learning_lessons").select("id,week_number,title,courses(title,level_number,position)").order("week_number").limit(1000);
      if (r.error) throw r.error;
      return r.data.sort((a, b) => (a.courses?.level_number ?? 0) - (b.courses?.level_number ?? 0) || (a.courses?.position ?? 0) - (b.courses?.position ?? 0) || a.week_number - b.week_number);
    },
  });
  const links = useQuery({ ...linksQuery(lessonId), enabled: !!lessonId });
  const done = () => qc.invalidateQueries({ queryKey: ["delivery-links", lessonId] });
  const add = useMutation({
    mutationFn: async (v: { role: string; label: string; delivery_system: string; launch_mode: string; external_ref: string }) => {
      const r = await supabase.from("delivery_links").insert({ lesson_id: lessonId, ...v });
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success("Link added"); void done(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add link"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const r = await supabase.from("delivery_links").delete().eq("id", id); if (r.error) throw r.error; },
    onSuccess: () => void done(),
  });
  return (
    <section className="portal-workspace-section">
      <h2>ETH / Moodle week links</h2>
      <p className="mb-3 text-sm text-muted-foreground">Point each week at read-only material and the live class in Moodle. Worksheets, Compass and journals stay in the Marketplace. Teacher guides and course plans are shown to teachers only.</p>
      <Label htmlFor="eth-week">Course week</Label>
      <select id="eth-week" value={lessonId} onChange={(e) => setLessonId(e.target.value)} className="mb-3 h-9 w-full rounded-md border border-input bg-card px-3">
        <option value="">Choose a week</option>
        {lessons.data?.map((l) => (<option key={l.id} value={l.id}>L{l.courses?.level_number} {l.courses?.title} · Week {l.week_number}: {l.title}</option>))}
      </select>
      {lessonId && (
        <>
          <ul className="mb-3 space-y-1 text-sm">
            {links.data?.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <span className="min-w-0 truncate">{ROLE_LABELS[l.role as DeliveryRole]} · {l.label} · {l.launch_mode === "sso" ? "Moodle sign-in" : "web link"} · {l.external_ref}</span>
                <Button size="sm" variant="ghost" onClick={() => remove.mutate(l.id)}>Remove</Button>
              </li>
            ))}
            {!links.data?.length && <li className="text-muted-foreground">No links for this week yet.</li>}
          </ul>
          <form className="grid gap-2 md:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            add.mutate({ role: String(f.get("role")), label: String(f.get("label")), delivery_system: String(f.get("system")), launch_mode: String(f.get("mode")), external_ref: String(f.get("ref")) });
            e.currentTarget.reset();
          }}>
            <div><Label htmlFor="eth-role">Type</Label><select id="eth-role" name="role" className="h-9 w-full rounded-md border border-input bg-card px-3">{DELIVERY_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
            <div><Label htmlFor="eth-label">Label</Label><Input id="eth-label" name="label" required maxLength={120} /></div>
            <div><Label htmlFor="eth-system">Delivered in</Label><select id="eth-system" name="system" className="h-9 w-full rounded-md border border-input bg-card px-3"><option value="moodle">Moodle</option><option value="eth">ETH</option></select></div>
            <div><Label htmlFor="eth-mode">Opens with</Label><select id="eth-mode" name="mode" className="h-9 w-full rounded-md border border-input bg-card px-3"><option value="sso">Moodle sign-in (secure)</option><option value="url">Plain web link</option></select></div>
            <div className="md:col-span-2"><Label htmlFor="eth-ref">Moodle reference or https link</Label><Input id="eth-ref" name="ref" required maxLength={500} placeholder="e.g. course/view.php?id=42" /></div>
            <Button size="sm" className="md:col-span-2" disabled={add.isPending}>Add link</Button>
          </form>
        </>
      )}
    </section>
  );
}

import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DELIVERY_ROLES, ROLE_LABELS, isSecureLink, type DeliveryRole } from "@/lib/week-links";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const linksQuery = (lessonId: string) =>
  queryOptions({
    queryKey: ["delivery-links", lessonId],
    queryFn: async () => {
      const r = await supabase.from("delivery_links").select("id,role,label,external_ref").eq("lesson_id", lessonId).order("created_at");
      if (r.error) throw r.error;
      return r.data;
    },
  });

/** Week links (plain web/Zoom links); RLS decides who sees each. */
export function DeliveryLinks({ lessonId }: { lessonId: string }) {
  const links = useQuery(linksQuery(lessonId));
  if (!links.data?.length) return null;
  return (
    <section aria-label="Class links" className="my-4 rounded-lg border border-border bg-card p-4">
      <h4 className="mb-2 font-bold">Class links</h4>
      <ul className="space-y-2">
        {links.data?.map((l) => (
          <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <span className="min-w-0">
              <b>{l.label}</b>
              <span className="block text-xs text-muted-foreground">{ROLE_LABELS[l.role as DeliveryRole] ?? l.role}</span>
            </span>
            <Button asChild size="sm" variant="outline" className="shrink-0">
              <a href={l.external_ref} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" /> Open</a>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Admin: attach web/Zoom links to a course week. */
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
    mutationFn: async (v: { role: string; label: string; external_ref: string }) => {
      if (!isSecureLink(v.external_ref)) throw new Error("Use a secure https:// link, such as a Zoom meeting link.");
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
      <h2>Week links</h2>
      <p className="mb-3 text-sm text-muted-foreground">Add web links to a course week: teacher guide and course plan (teachers only), student guide, and the Zoom live-class link (shown to families only while the child is enrolled).</p>
      <Label htmlFor="wl-week">Course week</Label>
      <select id="wl-week" value={lessonId} onChange={(e) => setLessonId(e.target.value)} className="mb-3 h-9 w-full rounded-md border border-input bg-card px-3">
        <option value="">Choose a week</option>
        {lessons.data?.map((l) => (<option key={l.id} value={l.id}>L{l.courses?.level_number} {l.courses?.title} · Week {l.week_number}: {l.title}</option>))}
      </select>
      {lessonId && (
        <>
          <ul className="mb-3 space-y-1 text-sm">
            {links.data?.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <span className="min-w-0 truncate">{ROLE_LABELS[l.role as DeliveryRole]} · {l.label} · {l.external_ref}</span>
                <Button size="sm" variant="ghost" onClick={() => remove.mutate(l.id)}>Remove</Button>
              </li>
            ))}
            {!links.data?.length && <li className="text-muted-foreground">No links for this week yet.</li>}
          </ul>
          <form className="grid gap-2 md:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            add.mutate({ role: String(f.get("role")), label: String(f.get("label")), external_ref: String(f.get("ref")).trim() });
            e.currentTarget.reset();
          }}>
            <div><Label htmlFor="wl-role">Type</Label><select id="wl-role" name="role" className="h-9 w-full rounded-md border border-input bg-card px-3">{DELIVERY_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
            <div><Label htmlFor="wl-label">Label</Label><Input id="wl-label" name="label" required maxLength={120} /></div>
            <div className="md:col-span-2"><Label htmlFor="wl-ref">Link (https://)</Label><Input id="wl-ref" name="ref" type="url" required maxLength={500} placeholder="https://zoom.us/j/…" /></div>
            <Button size="sm" className="md:col-span-2" disabled={add.isPending}>Add link</Button>
          </form>
        </>
      )}
    </section>
  );
}

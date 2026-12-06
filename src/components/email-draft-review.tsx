import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { sendEmailDraft } from "@/lib/email-send.functions";
import type { Database } from "@/integrations/supabase/types";
type DraftUpdate = Database["public"]["Tables"]["admin_agent_drafts"]["Update"];

const emailDraftsQuery = queryOptions({
  queryKey: ["email-drafts"],
  queryFn: async () => {
    const r = await supabase.from("admin_agent_drafts").select("*").eq("kind", "email").order("created_at", { ascending: false }).limit(30);
    if (r.error) throw r.error;
    return r.data ?? [];
  },
});

export function EmailDraftReview() {
  const { data } = useSuspenseQuery(emailDraftsQuery);
  const qc = useQueryClient();
  const send = useServerFn(sendEmailDraft);
  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ["email-drafts"] });
    qc.invalidateQueries({ queryKey: ["course-author"] });
    toast.success(msg);
  };
  const save = useMutation({
    mutationFn: async (v: { id: string; values: DraftUpdate }) => {
      const r = await supabase.from("admin_agent_drafts").update(v.values).eq("id", v.id);
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: () => done("Saved"),
    onError: (e: Error) => toast.error(e.message),
  });
  const sendNow = useMutation({
    mutationFn: (id: string) => send({ data: { id } }),
    onSuccess: () => done("Email sent"),
    onError: (e: Error) => { qc.invalidateQueries({ queryKey: ["email-drafts"] }); toast.error(e.message); },
  });
  return (
    <section className="portal-workspace-section">
      <h2>Email review & sending</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Emails go out from mail.questionscamp.com only after an admin approves them. Editing an approved email returns it to draft.
      </p>
      {!data.length && <p className="text-muted-foreground">No email drafts yet.</p>}
      {data.map((d) => {
        const locked = d.status === "sent";
        return (
          <form
            key={d.id}
            className="mb-5 space-y-2 border-b border-border pb-5"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const when = String(f.get("when") ?? "");
              save.mutate({
                id: d.id,
                values: {
                  recipient: String(f.get("to")).trim(),
                  subject: String(f.get("subject")).trim(),
                  body: String(f.get("body")),
                  send_after: when ? new Date(when).toISOString() : null,
                },
              });
            }}
          >
            <p className="text-xs uppercase text-muted-foreground">
              {d.status}
              {d.sent_at && ` · sent ${new Date(d.sent_at).toLocaleString()}`}
              {d.status === "approved" && d.send_after && ` · scheduled ${new Date(d.send_after).toLocaleString()}`}
            </p>
            {d.send_error && d.status !== "sent" && <p className="text-sm text-destructive">Last send failed: {d.send_error}</p>}
            <div className="grid gap-2 sm:grid-cols-3">
              <div><Label htmlFor={`to-${d.id}`}>To</Label><Input id={`to-${d.id}`} name="to" type="email" required defaultValue={d.recipient ?? ""} disabled={locked} /></div>
              <div><Label htmlFor={`subject-${d.id}`}>Subject</Label><Input id={`subject-${d.id}`} name="subject" required defaultValue={d.subject ?? ""} disabled={locked} /></div>
              <div><Label htmlFor={`when-${d.id}`}>Send at (optional)</Label><Input id={`when-${d.id}`} name="when" type="datetime-local" disabled={locked} /></div>
            </div>
            <Label htmlFor={`body-${d.id}`}>Message</Label>
            <Textarea id={`body-${d.id}`} name="body" rows={8} defaultValue={d.body} disabled={locked} />
            {!locked && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={save.isPending}>Save draft</Button>
                {d.status === "draft" && (
                  <Button type="button" size="sm" variant="secondary" disabled={save.isPending || !d.recipient || !d.subject}
                    onClick={() => save.mutate({ id: d.id, values: { status: "approved" } })}>Approve email</Button>
                )}
                {d.status === "approved" && (
                  <>
                    <Button type="button" size="sm" disabled={sendNow.isPending} onClick={() => sendNow.mutate(d.id)}>
                      {sendNow.isPending ? "Sending…" : "Send now"}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => save.mutate({ id: d.id, values: { status: "draft" } })}>Back to draft</Button>
                  </>
                )}
              </div>
            )}
          </form>
        );
      })}
    </section>
  );
}

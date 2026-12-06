import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { supportQuery, classNoticesQuery } from "@/lib/support";
export function SupportConversations({
  userId,
  admin = false,
}: {
  userId: string;
  admin?: boolean;
}) {
  const { data } = useSuspenseQuery(supportQuery(userId));
  const [selected, setSelected] = useState("");
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (v: { threadId?: string; subject?: string; message: string }) => {
      let id = v.threadId;
      if (!id) {
        const r = await supabase
          .from("support_threads")
          .insert({ user_id: userId, subject: v.subject ?? "Help request" })
          .select("id")
          .single();
        if (r.error) throw r.error;
        id = r.data.id;
      }
      const r = await supabase
        .from("support_messages")
        .insert({ thread_id: id, sender_id: userId, message: v.message });
      if (r.error) throw r.error;
      return id;
    },
    onSuccess: async (id) => {
      setSelected(id);
      await qc.invalidateQueries({ queryKey: ["support"] });
      toast.success("Message sent");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const thread = data.threads.find((t) => t.id === selected);
  const close = useMutation({
    mutationFn: async () => {
      if (!thread) return;
      const r = await supabase
        .from("support_threads")
        .update({ status: thread.status === "open" ? "closed" : "open" })
        .eq("id", thread.id);
      if (r.error) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["support"] }),
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section>
      <div className="mb-4 flex flex-wrap gap-2">
        {data.threads.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={selected === t.id ? "default" : "outline"}
            onClick={() => setSelected(t.id)}
          >
            {t.subject} · {t.status}
          </Button>
        ))}
        {!admin && (
          <Button size="sm" variant="secondary" onClick={() => setSelected("")}>
            <MessageCircle className="size-4" />
            New Help request
          </Button>
        )}
      </div>
      {thread ? (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-bold">{thread.subject}</h2>
            <Button
              size="sm"
              variant="outline"
              disabled={close.isPending}
              onClick={() => close.mutate()}
            >
              {thread.status === "open" ? "Close conversation" : "Reopen conversation"}
            </Button>
          </div>
          <div className="mb-4 space-y-3">
            {data.messages
              .filter((m) => m.thread_id === thread.id)
              .map((m) => (
                <article className="border-l-2 border-primary py-2 pl-3" key={m.id}>
                  <p className="text-xs font-bold text-muted-foreground">
                    {m.sender_id === userId ? "You" : admin ? "Member" : "Questions Camp"} ·{" "}
                    {new Date(m.created_at).toLocaleString()}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{m.message}</p>
                </article>
              ))}
          </div>
        </>
      ) : admin ? (
        <p className="text-muted-foreground">
          {data.threads.length ? "Choose a conversation to reply." : "No Help conversations yet."}
        </p>
      ) : null}
      {(!admin || thread) && (!thread || thread.status === "open") && (
        <form
          key={selected}
          className="max-w-2xl space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            save.mutate({
              message: String(fd.get("message")),
              ...(thread ? { threadId: thread.id } : { subject: String(fd.get("subject")) }),
            });
            e.currentTarget.reset();
          }}
        >
          {!thread && (
            <div>
              <Label htmlFor="help-subject">Subject</Label>
              <Input id="help-subject" name="subject" minLength={3} maxLength={160} required />
            </div>
          )}
          <div>
            <Label htmlFor="help-message">{thread ? "Reply" : "How can we help?"}</Label>
            <Textarea id="help-message" name="message" maxLength={4000} required rows={4} />
          </div>
          <Button disabled={save.isPending}>
            <Send className="size-4" />
            {save.isPending ? "Sending…" : "Send message"}
          </Button>
        </form>
      )}
    </section>
  );
}
export function ClassNoticeComposer({
  userId,
  listings,
}: {
  userId: string;
  listings: { id: string; title: string }[];
}) {
  const { data } = useSuspenseQuery(classNoticesQuery(userId));
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (v: { listing_id: string; message: string }) => {
      const r = await supabase.from("class_notices").insert({ ...v, sender_id: userId });
      if (r.error) throw r.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["class-notices"] });
      toast.success("Class notice sent in the app");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section className="portal-workspace-section">
      <h2>Program notices</h2>
      <form
        className="max-w-2xl space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          save.mutate({ listing_id: String(fd.get("listing")), message: String(fd.get("notice")) });
          e.currentTarget.reset();
        }}
      >
        <div>
          <Label htmlFor="notice-class">Class</Label>
          <select
            id="notice-class"
            name="listing"
            className="h-9 w-full rounded-md border border-input bg-card px-2"
            required
          >
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="notice-message">Notice to enrolled students and parents</Label>
          <Textarea id="notice-message" name="notice" maxLength={2000} required />
        </div>
        <Button disabled={save.isPending || !listings.length}>
          <Send className="size-4" />
          Send class notice
        </Button>
      </form>
      <div className="mt-4 space-y-3">
        {data
          .filter((n) => listings.some((l) => l.id === n.listing_id))
          .map((n) => (
            <article className="border-b border-border pb-3" key={n.id}>
              <p className="text-xs font-bold text-muted-foreground">
                {listings.find((l) => l.id === n.listing_id)?.title} ·{" "}
                {new Date(n.created_at).toLocaleDateString()}
              </p>
              <p className="mt-1 whitespace-pre-line">{n.message}</p>
            </article>
          ))}
      </div>
    </section>
  );
}

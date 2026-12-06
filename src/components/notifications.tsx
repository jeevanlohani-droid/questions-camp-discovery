import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/marketplace";

export function Notifications({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: profile } = useQuery(myProfileQuery(userId));
  const learning = useQuery({
    queryKey: ["learning-notifications", userId],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await supabase
        .from("learning_notifications")
        .select("id,message,read_at,destination")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const readLearning = useMutation({
    mutationFn: async (id: string) => {
      const r = await supabase
        .from("learning_notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id);
      if (r.error) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["learning-notifications", userId] }),
  });
  const q = useQuery({
    queryKey: ["notifications", userId],
    refetchInterval: 60000,
    queryFn: async () => {
      const r = await supabase
        .from("notifications")
        .select("id,message,read_at,student_record_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const read = useMutation({
    mutationFn: async (id: string) => {
      const r = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id);
      if (r.error) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", userId] }),
  });
  const unread = q.data?.some((n) => !n.read_at) || learning.data?.some((n) => !n.read_at);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={unread ? "Notifications — unread reminders" : "Notifications"}
          title="Notifications"
        >
          <Bell className="size-4" />
          {unread && <span className="size-2 rounded-full bg-accent" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-96 w-80 overflow-y-auto">
        <h2 className="font-semibold">Notifications</h2>
        {(q.isError || learning.isError) && (
          <p className="mt-3 text-sm text-destructive">Some reminders could not load.</p>
        )}
        {!q.data?.length && !learning.data?.length && (
          <p className="mt-3 text-sm text-muted-foreground">No reminders yet.</p>
        )}
        {learning.data?.length ? (
          <ul className="mt-3 space-y-3">
            {learning.data.map((n) => (
              <li key={n.id} className="border-t border-border pt-3">
                <p className={`text-sm ${n.read_at ? "text-muted-foreground" : "font-medium"}`}>
                  {n.message}
                </p>
                <Button asChild variant="link" size="sm" onClick={() => readLearning.mutate(n.id)}>
                  <Link
                    to={
                      n.destination === "support"
                        ? "/help"
                        : profile?.preview_role === "student"
                          ? "/student/week"
                          : profile?.preview_role === "teacher"
                            ? "/teacher"
                            : "/dashboard"
                    }
                  >
                    Open {n.destination === "support" ? "Help" : "learning"}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {q.data?.length ? (
          <ul className="mt-3 space-y-3">
            {q.data.map((n) => (
              <li key={n.id} className="border-t border-border pt-3">
                <p className={`text-sm ${n.read_at ? "text-muted-foreground" : "font-medium"}`}>
                  {n.message}
                </p>
                <Button asChild variant="link" size="sm" onClick={() => read.mutate(n.id)}>
                  <Link to="/compass">Open Compass</Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
export const supportQuery = (userId: string) =>
  queryOptions({
    queryKey: ["support", userId],
    queryFn: async () => {
      const [threads, messages] = await Promise.all([
        supabase
          .from("support_threads")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("support_messages").select("*").order("created_at").limit(1000),
      ]);
      for (const q of [threads, messages]) if (q.error) throw q.error;
      return { threads: threads.data ?? [], messages: messages.data ?? [] };
    },
  });
export const classNoticesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["class-notices", userId],
    queryFn: async () => {
      const r = await supabase
        .from("class_notices")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (r.error) throw r.error;
      return r.data ?? [];
    },
  });

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { effectiveMonthlyCents } from "./course-billing";
import { getStripeEnvironment, paymentsConfigured } from "./stripe";

export type CourseSession = { id: string; course_id: string; format: string; location: string | null; provider: { display_name: string } | null };

export const programPricesQuery = queryOptions({
  queryKey: ["program-prices"],
  queryFn: async () => {
    const { data, error } = await supabase.from("program_pricing").select("level_number,modality,monthly_cents,months,sandbox_monthly_cents").order("level_number").order("modality").limit(10);
    if (error) throw error;
    const environment = paymentsConfigured() ? getStripeEnvironment() : "live";
    return (data ?? []).map((tier) => ({ ...tier, monthly_cents: effectiveMonthlyCents(tier, environment) }));
  },
});

export const courseSessionsQuery = queryOptions({
  queryKey: ["listings", "by-course"],
  queryFn: async () => {
    const { data, error } = await supabase.from("listings")
      .select("id, course_id, format, location, provider:profiles!listings_provider_id_fkey(display_name)")
      .eq("status", "published").not("course_id", "is", null).order("start_date", { ascending: true, nullsFirst: false }).limit(200);
    if (error) throw error;
    return (data ?? []) as unknown as CourseSession[];
  },
});
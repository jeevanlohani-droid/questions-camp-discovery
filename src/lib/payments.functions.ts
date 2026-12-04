import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { startCheckout } from "./payments.server";

const env = z.enum(["sandbox", "live"]);
type Result = { clientSecret: string } | { error: string };

/** Course enrolment: price is derived server-side from the request's listing (level + modality). */
export const createCourseCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookingRequestId: z.string().uuid(), returnUrl: z.string().url(), environment: env }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const { data: req } = await context.supabase
      .from("booking_requests")
      .select("id, family_id, contact_email, listing:listings(format, course:courses(level_number))")
      .eq("id", data.bookingRequestId)
      .maybeSingle();
    const r = req as unknown as { family_id: string; contact_email: string; listing: { format: string; course: { level_number: number } | null } | null } | null;
    if (!r || r.family_id !== context.userId) return { error: "Booking request not found" };
    if (!r.listing?.course) return { error: "This listing isn't a priced program course" };
    return startCheckout({ kind: "course", level: r.listing.course.level_number, modality: r.listing.format, bookingRequestId: data.bookingRequestId, userId: context.userId, email: r.contact_email, returnUrl: data.returnUrl, environment: data.environment });
  });

export const createCompassCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ returnUrl: z.string().url(), environment: env }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const { data: u } = await context.supabase.auth.getUser();
    return startCheckout({ kind: "compass", userId: context.userId, email: u.user?.email ?? undefined, returnUrl: data.returnUrl, environment: data.environment });
  });

import { qcCardCheckoutAllowed } from "./pricing";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { startCheckout } from "./payments.server";
import { effectiveMonthlyCents } from "./course-billing";
import { compassPaymentReady } from './compass-payment-gate';

const env = z.enum(["sandbox", "live"]);
type Result = { clientSecret: string } | { error: string };

/** Course enrolment: price is derived server-side from the request's listing (level + modality). */
export const createCourseCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookingRequestId: z.string().uuid(), returnUrl: z.string().url(), environment: env }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const { data: req } = await context.supabase
      .from("booking_requests")
      .select("id, family_id, contact_email, provider_id, listing:listings(format, course:courses(level_number))")
      .eq("id", data.bookingRequestId)
      .maybeSingle();
    const r = req as unknown as { family_id: string; contact_email: string; provider_id: string; listing: { format: string; course: { level_number: number } | null } | null } | null;
    if (!r || r.family_id !== context.userId) return { error: "Booking request not found" };
    if (!r.listing?.course) return { error: "This listing isn't a priced program course" };
    const center = await context.supabase.rpc("has_role", { _user_id: r.provider_id, _role: "center" });
    if (center.error) return { error: "Could not confirm who runs this course" };
    if (!qcCardCheckoutAllowed(r.listing.format, center.data === true)) return { error: "This course is paid directly to the center or provider — send a request instead." };
    const tier = await context.supabase.from("program_pricing").select("monthly_cents,months,sandbox_monthly_cents,sandbox_stripe_price_id").eq("level_number", r.listing.course.level_number).eq("modality", r.listing.format).maybeSingle();
    if (tier.error || !tier.data) return { error: "This course has no online price yet — send a request instead." };
    return startCheckout({ kind: "course", level: r.listing.course.level_number, modality: r.listing.format, monthlyCents: effectiveMonthlyCents(tier.data, data.environment), stripePriceId: data.environment === "sandbox" ? tier.data.sandbox_stripe_price_id : null, months: tier.data.months, bookingRequestId: data.bookingRequestId, userId: context.userId, email: r.contact_email, returnUrl: data.returnUrl, environment: data.environment });
  });

export const createCompassCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ studentId: z.string().uuid(), returnUrl: z.string().url(), environment: env }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const [child, agreement, consent] = await Promise.all([
      context.supabase.from('student_records').select('parent_id,user_id').eq('id', data.studentId).maybeSingle(),
      context.supabase.rpc('has_parent_agreement', { _student: data.studentId }),
      context.supabase.rpc('has_child_consent', { _student: data.studentId, _purpose: 'compass' }),
    ]);
    const ownsChild = child.data?.parent_id === context.userId || child.data?.user_id === context.userId;
    if (child.error || agreement.error || consent.error || !compassPaymentReady(ownsChild, agreement.data === true, consent.data === true)) return { error: 'Review and sign the parental agreement and grant Curiosity Compass consent before payment.' };
    const { data: u } = await context.supabase.auth.getUser();
    return startCheckout({ kind: "compass", userId: context.userId, email: u.user?.email ?? undefined, returnUrl: data.returnUrl, environment: data.environment });
  });

export const createCompassRetakeCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ studentId: z.string().uuid(), respondent: z.enum(["student", "parent"]), returnUrl: z.string().url(), environment: z.literal("sandbox") }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const [child, agreement, consent] = await Promise.all([
      context.supabase.from('student_records').select('parent_id,user_id').eq('id', data.studentId).maybeSingle(),
      context.supabase.rpc('has_parent_agreement', { _student: data.studentId }),
      context.supabase.rpc('has_child_consent', { _student: data.studentId, _purpose: 'compass' }),
    ]);
    const ownsChild = child.data?.parent_id === context.userId || child.data?.user_id === context.userId;
    if (child.error || agreement.error || consent.error || !compassPaymentReady(ownsChild, agreement.data === true, consent.data === true)) return { error: 'Review and sign the parental agreement and grant Curiosity Compass consent before payment.' };
    const a = await context.supabase.rpc("compass_access", { _student_id: data.studentId, _respondent: data.respondent });
    const access = a.data as { reason?: string } | null;
    if (a.error || access?.reason !== "payment_required") return { error: "This questionnaire does not need a paid retake, or is not on your account." };
    const { data: u } = await context.supabase.auth.getUser();
    return startCheckout({ kind: "compass_retake", studentId: data.studentId, respondent: data.respondent, userId: context.userId, email: u.user?.email ?? undefined, returnUrl: data.returnUrl, environment: data.environment });
  });

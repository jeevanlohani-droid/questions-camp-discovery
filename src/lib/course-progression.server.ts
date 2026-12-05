import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { coursePriceId, matchesCoursePrice } from "./pricing";
import { createStripeClient } from "./stripe.server";

/** Only the signed test webhook can call this; never accepts a live environment. */
export async function progressTestCourse(paymentId: string) {
  const prepared = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: paymentId });
  if (prepared.error) throw prepared.error;
  const next = prepared.data;
  if (!next?.id || next.stripe_subscription_id) return;
  const check = await supabaseAdmin.from("payments").select("auto_progression").eq("id", paymentId).single();
  if (check.error) throw check.error;
  if (!check.data.auto_progression) return;
  const request = await supabaseAdmin.from("booking_requests").select("listing:listings(format,course:courses(level_number))").eq("id", next.booking_request_id ?? "").single();
  if (request.error) throw request.error;
  const listing = request.data.listing;
  if (!listing?.course || !next.stripe_customer_id || !next.months || !next.locked_monthly_cents) throw new Error("Next course billing details missing");
  const stripe = createStripeClient("sandbox");
  const fallback = coursePriceId(listing.course.level_number, listing.format);
  const price = next.locked_stripe_price_id ? await stripe.prices.retrieve(next.locked_stripe_price_id) : fallback ? (await stripe.prices.list({ lookup_keys: [fallback] })).data[0] : null;
  if (!price || price.livemode || !matchesCoursePrice(price, next.locked_monthly_cents)) throw new Error("Next course price is not configured; no charge was created");
  const customer = await stripe.customers.retrieve(next.stripe_customer_id);
  if (customer.deleted || customer.livemode || !customer.invoice_settings.default_payment_method) throw new Error("Next course needs a saved payment method; no charge was created");
  const end = new Date();
  end.setUTCMonth(end.getUTCMonth() + next.months);
  const courseEnd = Math.floor(end.getTime() / 1000) - 60;
  const sub = await stripe.subscriptions.create({
    customer: customer.id, items: [{ price: price.id }], default_payment_method: typeof customer.invoice_settings.default_payment_method === "string" ? customer.invoice_settings.default_payment_method : customer.invoice_settings.default_payment_method.id,
    cancel_at: courseEnd, proration_behavior: "none", payment_behavior: "allow_incomplete", off_session: true,
    metadata: { kind: "course", userId: next.user_id, bookingRequestId: next.booking_request_id ?? "", months: String(next.months), paymentId: next.id },
  }, { idempotencyKey: `qc-next-course-${next.id}` });
  const saved = await supabaseAdmin.from("payments").update({ stripe_subscription_id: sub.id, locked_stripe_price_id: price.id, course_end_at: new Date(courseEnd * 1000).toISOString(), status: sub.status === "active" ? "paid" : sub.status }).eq("id", next.id);
  if (saved.error) throw saved.error;
  const note = await supabaseAdmin.from("payments").update({ progression_note: sub.status === "active" ? "Next course enrolled at its current price" : "Next course needs payment confirmation" }).eq("id", paymentId);
  if (note.error) throw note.error;
  if (sub.status === "active" && next.booking_request_id) {
    const accepted = await supabaseAdmin.from("booking_requests").update({ status: "accepted" }).eq("id", next.booking_request_id).eq("status", "pending");
    if (accepted.error) throw accepted.error;
  }
}
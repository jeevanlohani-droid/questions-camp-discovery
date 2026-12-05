import type Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { COMPASS_PRICE_ID, coursePriceId, matchesCoursePrice } from "./pricing";
import { RETAKE_PRICE_ID, validRetakePrice } from "./compass-retakes";
import { type StripeEnv, createStripeClient, getStripeErrorMessage, resolveOrCreateCustomer } from "./stripe.server";
import { progressTestCourse } from "./course-progression.server";

type CheckoutInput =
  | { kind: "course"; level: number; modality: string; monthlyCents: number; stripePriceId?: string | null; months: number; bookingRequestId: string; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv }
  | { kind: "compass"; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv };
type RetakeInput = { kind: "compass_retake"; studentId: string; respondent: "student" | "parent"; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv };

export async function startCheckout(input: CheckoutInput | RetakeInput): Promise<{ clientSecret: string } | { error: string }> {
  const priceId = input.kind === "course" ? coursePriceId(input.level, input.modality) : input.kind === "compass_retake" ? RETAKE_PRICE_ID : COMPASS_PRICE_ID;
  if (!priceId) return { error: "This course has no online price yet — send a request instead." };
  const months = input.kind === "course" ? input.months : null;
  try {
    if (input.kind === "course" && input.environment === "sandbox") {
      const pending = await supabaseAdmin.from("course_price_changes").select("id").eq("level_number", input.level).eq("modality", input.modality).eq("status", "pending").limit(1);
      if (pending.error) throw pending.error;
      if (pending.data.length) return { error: "A test price update is being completed. Please request a spot or try checkout again shortly." };
    }
    const stripe = createStripeClient(input.environment);
    const price = input.kind === "course" && input.environment === "sandbox" && input.stripePriceId
      ? await stripe.prices.retrieve(input.stripePriceId, { expand: ["product"] })
      : (await stripe.prices.list({ lookup_keys: [priceId], expand: ["data.product"] })).data[0];
    if (!price) return { error: "Price not found" };
    if (input.kind === "course" && !matchesCoursePrice(price, input.monthlyCents)) return { error: "The catalogue price has changed and online payment is awaiting a matching Stripe price. Please request a spot and arrange payment with the provider." };
    if (input.kind === "compass_retake" && !validRetakePrice(price, input.environment)) return { error: "The $15 test-mode retake price is not configured correctly." };
    const customer = await resolveOrCreateCustomer(stripe, { email: input.email, userId: input.userId });
    const metadata: Record<string, string> = { userId: input.userId, kind: input.kind, priceId, ...(months && { months: String(months) }), ...(input.kind === "course" && { bookingRequestId: input.bookingRequestId, level: String(input.level), modality: input.modality }), ...(input.kind === "compass_retake" && { studentId: input.studentId, respondent: input.respondent }) };
    const recurring = price.type === "recurring";
    const productName = typeof price.product === "object" && "name" in price.product ? price.product.name : "Curiosity Compass";
    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: price.id, quantity: 1 }],
      mode: recurring ? "subscription" : "payment",
      ui_mode: "embedded_page",
      return_url: input.returnUrl,
      customer,
      metadata: { ...metadata, managed_payments: recurring ? "false" : "true" },
      // Live instruction: no tax automation until a head-office address is set in Stripe. The online Compass is digital: full compliance handling.
      ...(recurring
        ? { subscription_data: { metadata } }
        : { managed_payments: { enabled: true }, payment_intent_data: { description: productName } }),
    } as Stripe.Checkout.SessionCreateParams);
    const saved = await supabaseAdmin.from("payments").insert({
      user_id: input.userId, kind: input.kind, price_id: priceId, months, stripe_session_id: session.id, stripe_customer_id: customer,
      booking_request_id: input.kind === "course" ? input.bookingRequestId : null, environment: input.environment,
      ...(input.kind === "course" && { locked_monthly_cents: price.unit_amount, locked_stripe_price_id: price.id, auto_progression: input.environment === "sandbox" }),
      ...(input.kind === "compass_retake" && { student_record_id: input.studentId, respondent: input.respondent }),
    });
    if (saved.error) { await stripe.checkout.sessions.expire(session.id); throw saved.error; }
    if (input.kind === "course" && input.environment === "sandbox") {
      const current = await supabaseAdmin.from("program_pricing").select("sandbox_stripe_price_id,sandbox_monthly_cents").eq("level_number", input.level).eq("modality", input.modality).single();
      const changing = await supabaseAdmin.from("course_price_changes").select("id").eq("level_number", input.level).eq("modality", input.modality).eq("status", "pending").limit(1);
      if (current.error || changing.error || changing.data.length || (current.data.sandbox_stripe_price_id && current.data.sandbox_stripe_price_id !== price.id)) {
        await stripe.checkout.sessions.expire(session.id);
        return { error: "The current course price was just updated. Please reopen checkout to enrol at the current price, or request a spot." };
      }
    }
    return { clientSecret: session.client_secret ?? "" };
  } catch (error) {
    console.error("checkout failed", error);
    return { error: getStripeErrorMessage(error) };
  }
}

export async function handlePaymentEvent(event: { type: string; data: { object: any } }, env: StripeEnv) {
  const o = event.data.object;
  const now = new Date().toISOString();
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const paid = o.payment_status !== "unpaid";
      const subscriptionId = typeof o.subscription === "string" ? o.subscription : o.subscription?.id ?? null;
      await supabaseAdmin.from("payments").update({ status: paid ? "paid" : "processing", stripe_subscription_id: subscriptionId, updated_at: now }).eq("stripe_session_id", o.id).eq("environment", env);
      const months = Number(o.metadata?.months);
      if (paid && subscriptionId && months > 0) {
        // Course plans run for a fixed number of monthly payments, then stop.
        const stripe = createStripeClient(env);
        const sub = await stripe.subscriptions.retrieve(subscriptionId);
        if (env === "sandbox" && sub.default_payment_method) {
          const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
          const methodId = typeof sub.default_payment_method === "string" ? sub.default_payment_method : sub.default_payment_method.id;
          await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: methodId } });
        }
        const start = sub.start_date;
        const end = new Date(start * 1000);
        end.setUTCMonth(end.getUTCMonth() + months);
        const courseEnd = sub.cancel_at ?? Math.floor(end.getTime() / 1000) - 60;
        if (!sub.cancel_at && !sub.schedule) await stripe.subscriptions.update(subscriptionId, { cancel_at: courseEnd, proration_behavior: "none" });
        const lock = await supabaseAdmin.from("payments").update({ course_end_at: new Date(courseEnd * 1000).toISOString(), locked_monthly_cents: sub.items.data[0]?.price.unit_amount ?? null, locked_stripe_price_id: sub.items.data[0]?.price.id ?? null }).eq("stripe_session_id", o.id).eq("environment", env);
        if (lock.error) throw lock.error;
      }
      break;
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      await supabaseAdmin.from("payments").update({ status: event.type.endsWith("expired") ? "expired" : "failed", updated_at: now }).eq("stripe_session_id", o.id).eq("environment", env).neq("status", "paid");
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const naturallyFinished = event.type.endsWith("deleted") && o.cancel_at && o.ended_at >= o.cancel_at;
      const status = event.type.endsWith("deleted") ? (naturallyFinished ? "completed" : "canceled") : o.status === "active" ? "paid" : o.status;
      const saved = await supabaseAdmin.from("payments").update({ status, updated_at: now }).eq("stripe_subscription_id", o.id).eq("environment", env).select("id");
      if (saved.error) throw saved.error;
      if (naturallyFinished && env === "sandbox") for (const payment of saved.data) await progressTestCourse(payment.id);
      break;
    }
    case "invoice.paid": {
      const subId = o.parent?.subscription_details?.subscription ?? o.subscription;
      if (subId) {
        const saved = await supabaseAdmin.from("payments").update({ status: "paid", updated_at: now }).eq("stripe_subscription_id", subId).eq("environment", env).select("booking_request_id,previous_payment_id");
        if (saved.error) throw saved.error;
        for (const payment of saved.data) if (payment.previous_payment_id && payment.booking_request_id) {
          const accepted = await supabaseAdmin.from("booking_requests").update({ status: "accepted" }).eq("id", payment.booking_request_id).eq("status", "pending");
          if (accepted.error) throw accepted.error;
        }
      }
      break;
    }
    case "invoice.payment_failed": {
      const subId = o.parent?.subscription_details?.subscription ?? o.subscription;
      if (subId) await supabaseAdmin.from("payments").update({ status: "past_due", updated_at: now }).eq("stripe_subscription_id", subId).eq("environment", env);
      break;
    }
    default:
      break;
  }
}

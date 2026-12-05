import type Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { COMPASS_PRICE_ID, coursePriceId, matchesCoursePrice } from "./pricing";
import { RETAKE_PRICE_ID, validRetakePrice } from "./compass-retakes";
import { type StripeEnv, createStripeClient, getStripeErrorMessage, resolveOrCreateCustomer } from "./stripe.server";

type CheckoutInput =
  | { kind: "course"; level: number; modality: string; monthlyCents: number; months: number; bookingRequestId: string; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv }
  | { kind: "compass"; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv };
type RetakeInput = { kind: "compass_retake"; studentId: string; respondent: "student" | "parent"; userId: string; email?: string | undefined; returnUrl: string; environment: StripeEnv };

export async function startCheckout(input: CheckoutInput | RetakeInput): Promise<{ clientSecret: string } | { error: string }> {
  const priceId = input.kind === "course" ? coursePriceId(input.level, input.modality) : input.kind === "compass_retake" ? RETAKE_PRICE_ID : COMPASS_PRICE_ID;
  if (!priceId) return { error: "This course has no online price yet — send a request instead." };
  const months = input.kind === "course" ? input.months : null;
  try {
    const stripe = createStripeClient(input.environment);
    const prices = await stripe.prices.list({ lookup_keys: [priceId], expand: ["data.product"] });
    const price = prices.data[0];
    if (!price) return { error: "Price not found" };
    if (input.kind === "course" && !matchesCoursePrice(price, input.monthlyCents)) return { error: "The catalogue price has changed and online payment is awaiting a matching Stripe price. Please request a spot and arrange payment with the provider." };
    if (input.kind === "compass_retake" && !validRetakePrice(price, input.environment)) return { error: "The $15 test-mode retake price is not configured correctly." };
    const customer = await resolveOrCreateCustomer(stripe, { email: input.email, userId: input.userId });
    const metadata: Record<string, string> = { userId: input.userId, kind: input.kind, priceId, ...(months && { months: String(months) }), ...(input.kind === "course" && { bookingRequestId: input.bookingRequestId }), ...(input.kind === "compass_retake" && { studentId: input.studentId, respondent: input.respondent }) };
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
      ...(input.kind === "compass_retake" && { student_record_id: input.studentId, respondent: input.respondent }),
    });
    if (saved.error) { await stripe.checkout.sessions.expire(session.id); throw saved.error; }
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
        const start = sub.items.data[0]?.current_period_start ?? sub.start_date;
        const end = new Date(start * 1000);
        end.setUTCMonth(end.getUTCMonth() + months);
        if (!sub.cancel_at) await stripe.subscriptions.update(subscriptionId, { cancel_at: Math.floor(end.getTime() / 1000) - 60 });
      }
      break;
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      await supabaseAdmin.from("payments").update({ status: event.type.endsWith("expired") ? "expired" : "failed", updated_at: now }).eq("stripe_session_id", o.id).eq("environment", env).neq("status", "paid");
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const status = event.type.endsWith("deleted") ? (o.cancel_at ? "completed" : "canceled") : o.status === "active" ? "paid" : o.status;
      await supabaseAdmin.from("payments").update({ status, updated_at: now }).eq("stripe_subscription_id", o.id).eq("environment", env);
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

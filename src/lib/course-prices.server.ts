import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { coursePriceId, matchesCoursePrice } from "./pricing";
import { testTierPriceKey } from "./course-billing";
import { createStripeClient } from "./stripe.server";

export async function applyTestCoursePrice(change: { id: string; level_number: number; modality: string; monthly_cents: number; stripe_price_id: string | null }) {
  const stripe = createStripeClient("sandbox");
  const tier = await supabaseAdmin.from("program_pricing").select("sandbox_stripe_price_id").eq("level_number", change.level_number).eq("modality", change.modality).single();
  if (tier.error) throw tier.error;
  const legacyKey = coursePriceId(change.level_number, change.modality);
  if (!legacyKey) throw new Error("Course tier has no Stripe product.");
  const previous = tier.data.sandbox_stripe_price_id
    ? await stripe.prices.retrieve(tier.data.sandbox_stripe_price_id)
    : (await stripe.prices.list({ lookup_keys: [legacyKey] })).data[0];
  if (!previous || previous.livemode) throw new Error("Test course product not found. Booking requests remain available.");
  const product = typeof previous.product === "string" ? previous.product : previous.product.id;
  const key = testTierPriceKey(change.level_number, change.modality);
  const price = change.stripe_price_id ? await stripe.prices.retrieve(change.stripe_price_id) : await stripe.prices.create({
    product, currency: "usd", unit_amount: change.monthly_cents, recurring: { interval: "month" },
    lookup_key: key, transfer_lookup_key: true, ...(previous.tax_behavior && previous.tax_behavior !== "unspecified" && { tax_behavior: previous.tax_behavior }),
    metadata: { lovable_external_id: key, level: String(change.level_number), modality: change.modality },
  }, { idempotencyKey: `qc-price-${change.id}` });
  if (price.livemode || !matchesCoursePrice(price, change.monthly_cents)) throw new Error("The replacement test price does not match the requested amount.");
  const recorded = await supabaseAdmin.from("course_price_changes").update({ stripe_price_id: price.id }).eq("id", change.id);
  if (recorded.error) throw recorded.error;

  // Read every matching app payment, including open sessions and legacy price IDs.
  for (let offset = 0; ; offset += 200) {
    const rows = await supabaseAdmin.from("payments")
      .select("stripe_session_id,stripe_subscription_id,request:booking_requests!inner(listing:listings!inner(format,course:courses!inner(level_number)))")
      .eq("kind", "course").eq("environment", "sandbox").is("stripe_subscription_id", null)
      .eq("request.listing.format", change.modality).eq("request.listing.course.level_number", change.level_number)
      .order("id").range(offset, offset + 199);
    if (rows.error) throw rows.error;
    for (const row of rows.data) {
      if (!row.stripe_session_id.startsWith("cs_")) continue;
      const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
      if (session.livemode) throw new Error("Live checkout cannot be changed here.");
      if (session.status === "open") await stripe.checkout.sessions.expire(session.id);
    }
    if (rows.data.length < 200) break;
  }
  const finished = await supabaseAdmin.rpc("finish_test_price_change", { _change_id: change.id, _price_id: price.id });
  if (finished.error) throw finished.error;
  return { priceId: price.id };
}
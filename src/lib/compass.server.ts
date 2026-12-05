import { streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, type StripeEnv } from "./stripe.server";
import { readScores, strengthAndGrowth, fmtScore, type CompassResult } from "./compass";

export async function askDaVinci(opts: { respondent: "student" | "parent"; name: string; latest: CompassResult; baseline: CompassResult | null; question: string }) {
  const fmt = (r: CompassResult) => readScores(r).map((d) => `${d.name}: ${fmtScore(d.value)}/4`).join("; ");
  const { strongest, growth } = strengthAndGrowth(opts.latest);
  const profile = [
    `Child: ${opts.name}`,
    opts.respondent === "parent" ? "These results are the PARENT-OBSERVED version (provisional), answered by a parent about the child." : "These results are the child's own self-report.",
    `Latest Compass (${opts.latest.created_at.slice(0, 10)}): overall ${fmtScore(opts.latest.overall_score)}/4, ${opts.latest.band}. ${fmt(opts.latest)}`,
    opts.baseline ? `Baseline (${opts.baseline.created_at.slice(0, 10)}): overall ${fmtScore(opts.baseline.overall_score)}/4, ${opts.baseline.band}. ${fmt(opts.baseline)}` : "No earlier result yet.",
    `Strongest: ${strongest.name}. Growth area: ${growth.name}.`,
  ].join("\n");
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions:
      "You are DaVinci, the warm Questions Camp curiosity guide. Explain this child's Curiosity Compass results in plain, encouraging language a parent and child can both follow, and suggest 2–3 concrete, playful next steps. Ground everything in the profile given; never invent scores. Keep answers under 180 words. Scores show how often a behaviour shows up, not intelligence. Framing is developmental and non-evaluative: the goal is growth, not ranking. Never describe the child or a score as high, low, good or bad; use the band names (Emerging, Developing, Strong, Very Strong) as stages of growth.",
    input: [{ role: "user", content: `${profile}\n\nQuestion: ${opts.question || "Explain my results and what to try next."}` }],
  });
  let text = "";
  for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
  return text.trim();
}

/** Marks a Compass checkout paid from Stripe itself, so the assessment unlocks even before the webhook lands. */
export async function confirmCompassSession(sessionId: string, userId: string, env: StripeEnv) {
  const stripe = createStripeClient(env);
  const s = await stripe.checkout.sessions.retrieve(sessionId);
  if (s.metadata?.["userId"] !== userId || !["compass", "compass_retake"].includes(s.metadata?.["kind"] ?? "")) return { paid: false };
  const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
  if (paid) {
    const saved = await supabaseAdmin.from("payments").update({ status: "paid", updated_at: new Date().toISOString() }).eq("stripe_session_id", sessionId).eq("user_id", userId).eq("environment", env).select("id").maybeSingle();
    if (saved.error || !saved.data) return { paid: false };
  }
  return { paid };
}

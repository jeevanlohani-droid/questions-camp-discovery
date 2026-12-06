import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { askDaVinci, confirmCompassSession } from "./compass.server";
import { canUseDaVinci } from "./davinci-access";

export const davinciChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ studentId: z.string().uuid(), question: z.string().max(500), respondent: z.enum(["student", "parent"]).default("student") }).parse(d))
  .handler(async ({ data, context }): Promise<{ answer: string } | { error: string }> => {
    const sb = context.supabase;
    const [s, r, e] = await Promise.all([
      sb.from("student_records").select("name,user_id").eq("id", data.studentId).maybeSingle(),
      sb.from("compass_results").select("*").eq("student_record_id", data.studentId).eq("respondent", data.respondent).order("created_at").limit(50),
      sb.rpc("active_course_enrollment", { _student: data.studentId }),
    ]);
    if (!s.data) return { error: "Student not found" };
    if (s.error || r.error || e.error) return { error: "Could not verify student access." };
    if (!canUseDaVinci(e.data === true, s.data.user_id === context.userId, data.respondent)) return { error: "DaVinci is available only to actively enrolled students in their own account." };
    const consent = await sb.rpc("has_child_consent", { _student: data.studentId, _purpose: "ai_personalization" });
    if (consent.error || !consent.data) return { error: "A parent must grant separate AI-personalization consent before using DaVinci." };
    const results = r.data ?? [];
    const latest = results[results.length - 1];
    if (!latest) return { error: "Take the Compass first." };
    try {
      const answer = await askDaVinci({ respondent: data.respondent, name: s.data.name, latest, baseline: results.length > 1 ? (results[0] ?? null) : null, question: data.question });
      return { answer };
    } catch (err) {
      console.error("davinci failed", err);
      return { error: "DaVinci couldn't answer right now. Please try again in a moment." };
    }
  });

export const confirmCompassPurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ sessionId: z.string().min(5).max(200), environment: z.enum(["sandbox", "live"]) }).parse(d))
  .handler(async ({ data, context }) => {
    try {
      return await confirmCompassSession(data.sessionId, context.userId, data.environment);
    } catch (err) {
      console.error("confirm compass failed", err);
      return { paid: false };
    }
  });

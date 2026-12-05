import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { applyTestCoursePrice } from "./course-prices.server";
import { getStripeErrorMessage } from "./stripe.server";

export const changeTestCoursePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ level: z.number().int().min(1).max(5), modality: z.enum(["online", "in_person"]), monthlyCents: z.number().int().positive().max(2147483647), environment: z.literal("sandbox") }).parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) return { error: "Administrator access required" };
    try {
      const pending = await context.supabase.rpc("admin_begin_test_price_change", { _level_number: data.level, _modality: data.modality, _monthly_cents: data.monthlyCents });
      if (pending.error) return { error: pending.error.message };
      return await applyTestCoursePrice(pending.data);
    } catch (error) {
      return { error: `${getStripeErrorMessage(error)}. Retry the same amount to finish this test price change; booking requests remain available.` };
    }
  });
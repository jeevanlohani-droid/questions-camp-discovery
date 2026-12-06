import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const adminAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("Administrator access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 100 });
    if (result.error) throw result.error;
    return result.data.users.map((u) => ({
      id: u.id,
      email: u.email ?? "",
      bannedUntil: u.banned_until ?? null,
      lastSignIn: u.last_sign_in_at ?? null,
    }));
  });
export const adminAccountAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        action: z.enum(["invite", "reset", "deactivate", "reactivate"]),
        userId: z.string().uuid().optional(),
        email: z.string().email().optional(),
        name: z.string().min(2).max(100).optional(),
        origin: z.string().url(),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("Administrator access required");
    const { getRequest } = await import("@tanstack/react-start/server");
    const origin = new URL(getRequest().url).origin;
    if (new URL(data.origin).origin !== origin) throw new Error("Invalid return address");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let target = data.userId ?? null;
    if (data.action === "invite") {
      if (!data.email || !data.name) throw new Error("Name and email required");
      const r = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
        data: { display_name: data.name },
        redirectTo: `${origin}/reset-password`,
      });
      if (r.error) throw r.error;
      target = r.data.user.id;
    } else {
      if (!data.userId) throw new Error("Choose an account");
      const r = await supabaseAdmin.auth.admin.getUserById(data.userId);
      if (r.error) throw r.error;
      if (data.action === "reset") {
        if (!r.data.user.email) throw new Error("This account has no email");
        const reset = await supabaseAdmin.auth.resetPasswordForEmail(r.data.user.email, {
          redirectTo: `${origin}/reset-password`,
        });
        if (reset.error) throw reset.error;
      } else {
        if (data.userId === context.userId)
          throw new Error("You cannot deactivate your own administrator account");
        const admin = await context.supabase.rpc("has_role", {
          _user_id: data.userId,
          _role: "admin",
        });
        if (admin.error) throw admin.error;
        if (admin.data && data.action === "deactivate")
          throw new Error("Remove administrator access before deactivating this account");
        const change = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
          ban_duration: data.action === "deactivate" ? "876000h" : "none",
        });
        if (change.error) throw change.error;
      }
    }
    const audit = await supabaseAdmin
      .from("operational_audit")
      .insert({ actor_id: context.userId, action: `Account ${data.action}`, target_id: target });
    if (audit.error) throw audit.error;
    return { success: true };
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildSsoUrl } from "./eth.server";

export const launchDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ linkId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    // RLS hides links for weeks the caller cannot read and teacher-only links from non-teachers.
    const link = await sb.from("delivery_links").select("id,role,external_ref,launch_mode,lesson_id,learning_lessons(course_id)").eq("id", data.linkId).maybeSingle();
    if (link.error || !link.data) return { ok: false as const, reason: "This link is not available to you." };
    const l = link.data;
    const [admin, teacher] = await Promise.all([
      sb.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      sb.rpc("has_role", { _user_id: context.userId, _role: "teacher" }),
    ]);
    let studentId = "";
    if (!admin.data && !teacher.data) {
      const courseId = (l.learning_lessons as { course_id: string } | null)?.course_id;
      const own = await sb.from("student_records").select("id").eq("user_id", context.userId).limit(5);
      for (const s of own.data ?? []) {
        const listings = await sb.from("enrollments").select("listing_id,listings!inner(course_id)").eq("student_record_id", s.id).eq("listings.course_id", courseId ?? "");
        for (const e of listings.data ?? []) {
          const active = await sb.rpc("active_course_enrollment", { _student: s.id, _listing: e.listing_id });
          if (active.data) studentId = s.id;
        }
      }
      if (!studentId) return { ok: false as const, reason: "Live class opens only while you are enrolled in this course." };
    }
    if (l.launch_mode === "url") {
      if (!/^https:\/\//.test(l.external_ref)) return { ok: false as const, reason: "This link is not a secure web address." };
      return { ok: true as const, url: l.external_ref };
    }
    const base = process.env["MOODLE_BASE_URL"];
    const secret = process.env["MOODLE_SSO_SECRET"];
    if (!base || !secret) return { ok: false as const, reason: "The Moodle connection is not set up yet." };
    const user = await sb.auth.getUser();
    const email = user.data.user?.email;
    if (!email) return { ok: false as const, reason: "Your account has no email for Moodle sign-in." };
    return { ok: true as const, url: buildSsoUrl(base, secret, { email, ref: l.external_ref, studentId, ts: Math.floor(Date.now() / 1000) }) };
  });

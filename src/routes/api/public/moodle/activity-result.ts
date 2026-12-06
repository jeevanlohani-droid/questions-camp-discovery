import { createFileRoute } from "@tanstack/react-router";
import { moodleResultSchema, timestampFresh } from "@/lib/eth";
import { signatureMatches } from "@/lib/eth.server";

// Moodle → Marketplace results bridge. Caller signs `${timestamp}.${rawBody}` with MOODLE_RESULTS_SECRET.
export const Route = createFileRoute("/api/public/moodle/activity-result")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["MOODLE_RESULTS_SECRET"];
        if (!secret) return new Response("Not configured", { status: 503 });
        const ts = Number(request.headers.get("x-qc-timestamp") ?? "");
        const sig = request.headers.get("x-qc-signature") ?? "";
        const body = await request.text();
        if (!timestampFresh(ts, Math.floor(Date.now() / 1000)) || !signatureMatches(secret, `${ts}.${body}`, sig))
          return new Response("Invalid signature", { status: 401 });
        let json: unknown;
        try { json = JSON.parse(body); } catch { return new Response("Invalid JSON", { status: 400 }); }
        const parsed = moodleResultSchema.safeParse(json);
        if (!parsed.success) return new Response("Invalid payload", { status: 400 });
        const r = parsed.data;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // The student must be enrolled in the course this week belongs to.
        const lesson = await supabaseAdmin.from("learning_lessons").select("course_id").eq("id", r.lesson_id).maybeSingle();
        const enrolled = lesson.data
          ? await supabaseAdmin.from("enrollments").select("id,listings!inner(course_id)").eq("student_record_id", r.qc_student_id).eq("listings.course_id", lesson.data.course_id).limit(1)
          : null;
        if (!enrolled?.data?.length) return new Response("Unknown enrolment", { status: 422 });
        const saved = await supabaseAdmin.from("moodle_activity_results").upsert({
          student_record_id: r.qc_student_id, lesson_id: r.lesson_id, external_ref: r.external_ref,
          external_attempt_id: r.attempt_id, grade: r.grade ?? null, max_grade: r.max_grade ?? null,
          response: (r.response ?? {}) as never, completed_at: r.completed_at ?? null,
        }, { onConflict: "external_ref,external_attempt_id" });
        if (saved.error) { console.error("moodle result save failed", saved.error.message); return new Response("Save failed", { status: 500 }); }
        return Response.json({ ok: true });
      },
    },
  },
});

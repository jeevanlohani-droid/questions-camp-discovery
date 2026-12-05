import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const fixturePath = process.env["COURSE_BILLING_TEST_FIXTURE"];
describe.skipIf(!fixturePath)("persisted per-course billing rules", () => {
  const fixture = fixturePath ? JSON.parse(readFileSync(fixturePath, "utf8")) as { payment: string } : { payment: "" };
  it("refuses changing the enrolled $120 price to $125", async () => {
    const r = await supabaseAdmin.from("payments").update({ locked_monthly_cents: 12500 }).eq("id", fixture.payment);
    expect(r.error?.message).toBe("Enrolled course price is locked for its whole run");
  });
  it("creates exactly one next course at its current $125 price even on retries", async () => {
    const a = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: fixture.payment });
    const b = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: fixture.payment });
    expect(a.error).toBeNull(); expect(b.error).toBeNull();
    expect(a.data?.id).toBeTruthy(); expect(a.data?.id).toBe(b.data?.id);
    expect(a.data?.locked_monthly_cents).toBe(12500);
    const rows = await supabaseAdmin.from("payments").select("id").eq("previous_payment_id", fixture.payment);
    expect(rows.data).toHaveLength(1);
  });
  it("does not charge after parent cancellation, and pauses missing prerequisites or an unavailable next session", async () => {
    const current = await supabaseAdmin.from("payments").select("*").eq("previous_payment_id", fixture.payment).single();
    if (current.error) throw current.error;
    const id = crypto.randomUUID();
    const created = await supabaseAdmin.from("payments").insert({ user_id: current.data.user_id, booking_request_id: current.data.booking_request_id, student_record_id: current.data.student_record_id, kind: "course", price_id: current.data.price_id, months: 3, stripe_session_id: `auto_${id}`, stripe_customer_id: current.data.stripe_customer_id, environment: "sandbox", status: "completed", course_end_at: new Date(Date.now() - 60000).toISOString(), auto_progression: false }).select("id").single();
    if (created.error) throw created.error;
    const completionIds: string[] = [];
    try {
      const canceled = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: created.data.id });
      expect(canceled.error).toBeNull(); expect(canceled.data?.id ?? null).toBeNull();
      await supabaseAdmin.from("payments").update({ auto_progression: true }).eq("id", created.data.id);
      const locked = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: created.data.id });
      expect(locked.error).toBeNull(); expect(locked.data?.id ?? null).toBeNull();
      const note = await supabaseAdmin.from("payments").select("progression_note").eq("id", created.data.id).single();
      expect(note.data?.progression_note).toBe("Next course paused: previous-level completions are needed");
      const courses = await supabaseAdmin.from("courses").select("id").eq("level_number", 2);
      const booking = await supabaseAdmin.from("booking_requests").select("student_record_id").eq("id", current.data.booking_request_id ?? "").single();
      if (!booking.data?.student_record_id || courses.error) throw new Error("Fixture child missing");
      for (const course of courses.data) {
        const r = await supabaseAdmin.from("student_course_completions").insert({ student_record_id: booking.data.student_record_id, course_id: course.id }).select("id").single();
        if (r.error) throw r.error;
        completionIds.push(r.data.id);
      }
      const unavailable = await supabaseAdmin.rpc("prepare_next_test_course", { _payment_id: created.data.id });
      expect(unavailable.error).toBeNull(); expect(unavailable.data?.id ?? null).toBeNull();
      const unavailableNote = await supabaseAdmin.from("payments").select("progression_note").eq("id", created.data.id).single();
      expect(unavailableNote.data?.progression_note).toBe("Next course paused: no available next-course session with the same provider and modality");
      const next = await supabaseAdmin.from("payments").select("id").eq("previous_payment_id", created.data.id);
      expect(next.data).toHaveLength(0);
    } finally {
      if (completionIds.length) await supabaseAdmin.from("student_course_completions").delete().in("id", completionIds);
      await supabaseAdmin.from("payments").delete().eq("id", created.data.id);
    }
  });
});

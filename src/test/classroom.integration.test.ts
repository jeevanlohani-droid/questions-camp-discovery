import { describe, expect, it } from "vitest";

const url = process.env["CLASSROOM_TEST_URL"] ?? "";
const key = process.env["CLASSROOM_TEST_KEY"] ?? "";
const token = process.env["CLASSROOM_TEST_TOKEN"] ?? "";
const listing = "cc000000-0000-4000-8000-000000000002";
async function request(path: string, method = "GET", body?: object) {
  return fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe.skipIf(!url || !key || !token)("demo teacher classroom persistence", () => {
  it("reads back the completed 75-minute class and its recap", async () => {
    const r = await request(`class_sessions?listing_id=eq.${listing}&session_date=eq.2026-12-06`);
    expect(r.ok).toBe(true);
    expect(await r.json()).toEqual([expect.objectContaining({
      minutes: 75,
      completed_at: expect.any(String),
      summary: "Stage 1 verified classroom save: reviewed evidence, compared measurements and assigned catch-up.",
    })]);
  });
  it("reads back the saved attendance and catch-up note", async () => {
    const r = await request(`session_attendance?select=*,class_sessions!inner(listing_id,session_date)&class_sessions.listing_id=eq.${listing}&class_sessions.session_date=eq.2026-12-06`);
    expect(r.ok).toBe(true);
    expect(await r.json()).toEqual(expect.arrayContaining([
      expect.objectContaining({ status: "late" }),
      expect.objectContaining({ status: "absent", catch_up_done: true, catch_up_note: "Stage 1 verified catch-up: repeat the measurement and send a checkable claim." }),
    ]));
  });
  it("reads back the updated feedback, reply and rubric", async () => {
    const r = await request("worksheet_reviews?feedback=like.Stage%201%20verified%3A*");
    expect(r.ok).toBe(true);
    expect(await r.json()).toEqual(expect.arrayContaining([expect.objectContaining({
      feedback: "Stage 1 verified: repeat the height measurement three times and compare your evidence. Keep checking!",
      teacher_reply: "Yes — compare with another team using the same measurement method.",
      claim_proof: "Met", checkable_claim: "Met", evidence: "Met",
    })]));
  });
  it("does not rewrite a completed class or its recorded minutes", async () => {
    const r = await request(`class_sessions?listing_id=eq.${listing}&session_date=eq.2026-12-06`, "PATCH", { minutes: 90 });
    expect(r.ok).toBe(true);
    expect(await r.json()).toEqual([]);
    const saved = await request(`class_sessions?listing_id=eq.${listing}&session_date=eq.2026-12-06&select=minutes`);
    expect(await saved.json()).toEqual([{ minutes: 75 }]);
  });
});
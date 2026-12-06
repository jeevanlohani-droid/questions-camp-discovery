import { describe, it, expect } from "vitest";
const base = process.env["TEACHER_TEST_URL"] ?? "",
  key = process.env["TEACHER_TEST_KEY"] ?? "",
  token = process.env["TEACHER_TEST_TOKEN"] ?? "",
  uid = process.env["TEACHER_TEST_USER"] ?? "";
async function request(path: string, method = "GET", body?: object, bearer = token) {
  return fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${bearer}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
describe.skipIf(!token)("teacher onboarding database guardrails", () => {
  it("rejects self-approved certification", async () => {
    const r = await request(`teacher_onboarding?user_id=eq.${uid}`, "PATCH", {
      review_status: "approved",
    });
    expect(r.ok).toBe(false);
  });
  it("does not let a teacher forge training completion", async () => {
    const r = await request("teacher_training_progress", "POST", {
      user_id: uid,
      module_id: "m6",
      score: 100,
      passed_at: new Date().toISOString(),
    });
    expect(r.status).toBe(403);
  });
  it("keeps server grading keys private", async () => {
    const r = await request("teacher_training_modules?select=answer_key");
    expect(r.status).toBe(403);
  });
  it("rejects below-bachelors submitted profiles", async () => {
    const r = await request(`teacher_onboarding?user_id=eq.${uid}`, "PATCH", {
      qualification: "Below bachelor's",
    });
    expect(r.ok).toBe(false);
  });
  it("requires prior courses before stage two", async () => {
    const r = await request("rpc/teacher_training_action", "POST", { p_module: "p2a" });
    expect(r.ok).toBe(false);
  });
  it("requires reading before quiz submission", async () => {
    const r = await request("rpc/teacher_training_action", "POST", {
      p_module: "p1c",
      p_answers: [1],
    });
    expect(r.ok).toBe(false);
  });
  it("rejects incomplete quizzes", async () => {
    await request("rpc/teacher_training_action", "POST", { p_module: "p1a" });
    const r = await request("rpc/teacher_training_action", "POST", {
      p_module: "p1a",
      p_answers: [1],
    });
    expect(r.ok).toBe(false);
  });
  it("rejects non-existent document attachments", async () => {
    const r = await request(`teacher_onboarding?user_id=eq.${uid}`, "PATCH", {
      id_document: `${uid}/id/missing.pdf`,
    });
    expect(r.ok).toBe(false);
  });
  it("rejects certification before all 13 quizzes pass", async () => {
    const r = await request("rpc/request_teacher_certification", "POST", {});
    expect(r.ok).toBe(false);
  });
  it("does not expose private profiles to unsigned visitors", async () => {
    const r = await request("teacher_onboarding?select=user_id", "GET", undefined, key);
    expect(r.ok).toBe(false);
  });
});

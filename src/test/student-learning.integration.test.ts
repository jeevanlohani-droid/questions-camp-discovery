import { beforeAll, describe, expect, it } from "vitest";

const url = process.env["ROLE_TEST_URL"] ?? "";
const key = process.env["ROLE_TEST_KEY"] ?? "";
const accounts = process.env["ROLE_TEST_ACCOUNTS"];
const studentId = process.env["LEARNING_TEST_STUDENT_ID"];
const lessonId = process.env["LEARNING_TEST_LESSON_ID"];
const tokens = new Map<string, string>();
async function request(role: string, path: string, method = "GET", body?: object) {
  const token = tokens.get(role);
  if (!token) throw new Error("Missing test session");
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
describe.skipIf(!accounts || !studentId || !lessonId)(
  "student learning database permissions",
  () => {
    beforeAll(async () => {
      for (const account of JSON.parse(accounts ?? "[]") as {
        role: string;
        email: string;
        password: string;
      }[]) {
        const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
          method: "POST",
          headers: { apikey: key, "Content-Type": "application/json" },
          body: JSON.stringify({ email: account.email, password: account.password }),
        });
        if (!r.ok) throw new Error("Test account sign-in failed");
        const session = (await r.json()) as { access_token: string };
        tokens.set(account.role, session.access_token);
      }
    }, 30000);
    it("keeps a student's journal private from parent and teacher accounts", async () => {
      for (const role of ["parent", "teacher"]) {
        const r = await request(role, `student_journals?student_record_id=eq.${studentId}`);
        expect(r.ok).toBe(true);
        expect(await r.json()).toEqual([]);
      }
    });
    it("rejects parent-created worksheets even for the parent's enrolled child", async () => {
      const r = await request("parent", "student_worksheets", "POST", {
        student_record_id: studentId,
        lesson_id: lessonId,
        truth_claim: "Parent must not submit as the child",
        submitted: true,
      });
      expect(r.ok).toBe(false);
      expect(r.status).toBe(403);
    });
    it("lets the assigned teacher read submitted work without granting parent access", async () => {
      const path = `student_worksheets?student_record_id=eq.${studentId}&lesson_id=eq.${lessonId}`;
      const teacher = await request("teacher", path);
      expect(teacher.ok).toBe(true);
      expect(await teacher.json()).toEqual(expect.arrayContaining([expect.objectContaining({ submitted: true, truth_claim: "Three repeated measurements can help me test a claim." })]));
      const parent = await request("parent", path);
      expect(parent.ok).toBe(true);
      expect(await parent.json()).toEqual([]);
    });
    it("rejects a submitted worksheet without a Truth Test claim at the database boundary", async () => {
      const r = await request("student", "student_worksheets", "POST", {
        student_record_id: studentId,
        lesson_id: lessonId,
        truth_claim: " ",
        submitted: true,
      });
      expect(r.ok).toBe(false);
      const error = (await r.json()) as { code: string };
      expect(error.code).toBe("23514");
    });
  },
);

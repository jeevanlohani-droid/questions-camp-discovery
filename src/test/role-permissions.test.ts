import { beforeAll, describe, expect, it } from "vitest";
type Account = { role: string; email: string; password: string; id: string };
const configuration = process.env["ROLE_TEST_ACCOUNTS"];
const url = process.env["ROLE_TEST_URL"] ?? "";
const key = process.env["ROLE_TEST_KEY"] ?? "";
const sessions = new Map<string, string>();
let studentId = "";
let currentCourse = "";
let lockedCourse = "";
let parentId = "";
let assignedStudent = "";
let firstCourse = "";
async function request(role: string, path: string, body?: unknown, method = body ? "POST" : "GET") {
  const token = sessions.get(role);
  if (!token) throw new Error("Test session missing");
  return fetch(`${url}${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
describe.skipIf(!configuration)("live role permissions", () => {
  beforeAll(async () => {
    const accounts = JSON.parse(configuration ?? "[]") as Account[];
    for (const account of accounts) {
      const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ email: account.email, password: account.password }),
      });
      if (!r.ok) throw new Error("Demo sign-in failed");
      const session = (await r.json()) as { access_token: string };
      sessions.set(account.role, session.access_token);
      if (account.role === "parent") parentId = account.id;
    }
    const students = (await (
      await request("parent", "/rest/v1/student_records?select=id,name")
    ).json()) as { id: string; name: string }[];
    studentId = students.find((s) => s.name === "Leo Rivera")?.id ?? "";
    assignedStudent = students.find((s) => s.name === "Nora Rivera")?.id ?? "";
    const courses = (await (
      await request("parent", "/rest/v1/courses?select=id,level_number,position")
    ).json()) as { id: string; level_number: number; position: number }[];
    currentCourse = courses.find((c) => c.level_number === 1 && c.position === 2)?.id ?? "";
    firstCourse = courses.find((c) => c.level_number === 1 && c.position === 1)?.id ?? "";
    lockedCourse = courses.find((c) => c.level_number === 5 && c.position === 1)?.id ?? "";
    if (!studentId || !currentCourse || !lockedCourse)
      throw new Error("Connected fixtures missing");
  }, 30000);
  it("parent can read both of their children", async () => {
    const r = await request(
      "parent",
      `/rest/v1/student_records?parent_id=eq.${parentId}&select=name`,
    );
    expect(r.status).toBe(200);
    const rows = (await r.json()) as { name: string }[];
    expect(rows.map((s) => s.name)).toEqual(
      expect.arrayContaining(["Leo Rivera", "Maya (Demo Student)"]),
    );
  });
  it("parent cannot mark a child course complete", async () => {
    const r = await request("parent", "/rest/v1/rpc/mark_student_complete", {
      _student_id: studentId,
      _course_id: currentCourse,
    });
    expect(r.ok).toBe(false);
    expect(((await r.json()) as { message: string }).message).toBe(
      "Only an assigned teacher or administrator can record completion",
    );
  });
  it("teacher cannot complete a course outside their assigned accepted class", async () => {
    const r = await request("teacher", "/rest/v1/rpc/mark_student_complete", {
      _student_id: studentId,
      _course_id: currentCourse,
    });
    expect(r.ok).toBe(false);
    expect(((await r.json()) as { message: string }).message).toBe(
      "Only an assigned teacher or administrator can record completion",
    );
  });
  it("admin cannot bypass earlier level completion", async () => {
    const r = await request("admin", "/rest/v1/rpc/mark_student_complete", {
      _student_id: studentId,
      _course_id: lockedCourse,
    });
    expect(r.ok).toBe(false);
    expect(((await r.json()) as { message: string }).message).toBe(
      "Complete the earlier levels first",
    );
  });
  it("role preview cannot grant administrator permissions", async () => {
    const r = await request("parent", "/rest/v1/rpc/admin_set_role", {
      _user_id: parentId,
      _role: "admin",
      _enabled: true,
    });
    expect(r.ok).toBe(false);
    expect(((await r.json()) as { message: string }).message).toBe("Administrator access required");
  });
  it("center cannot directly write student completions", async () => {
    const r = await request("center", "/rest/v1/student_course_completions", {
      student_record_id: studentId,
      course_id: currentCourse,
    });
    expect(r.ok).toBe(false);
  });
  it("assigned teacher can record completion idempotently for an accepted student", async () => {
    expect(assignedStudent).not.toBe("");
    const r = await request("teacher", "/rest/v1/rpc/mark_student_complete", {
      _student_id: assignedStudent, _course_id: firstCourse,
    });
    expect(r.ok).toBe(true);
    const rows = await (await request("teacher", `/rest/v1/student_course_completions?student_record_id=eq.${assignedStudent}&course_id=eq.${firstCourse}&select=course_id`)).json() as { course_id: string }[];
    expect(rows).toEqual([{ course_id: firstCourse }]);
  });
  it("admin can record a student course completion", async () => {
    const r = await request("admin", "/rest/v1/rpc/mark_student_complete", {
      _student_id: studentId, _course_id: firstCourse,
    });
    expect(r.ok).toBe(true);
  });
});

describe("parental agreement at enrolment", () => {
  it("needs the parent's name, acceptance and learning data consent; other consents are optional", async () => {
    const { canSignParentAgreement } = await import("@/lib/parent-agreement");
    expect(canSignParentAgreement("Ana Lee", { learning_data: true }, true)).toBe(true);
    expect(canSignParentAgreement("Ana Lee", { learning_data: false, compass: true }, true)).toBe(false);
    expect(canSignParentAgreement("Ana Lee", { learning_data: true }, false)).toBe(false);
    expect(canSignParentAgreement(" ", { learning_data: true }, true)).toBe(false);
  });
});

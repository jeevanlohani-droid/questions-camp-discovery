import { describe, expect, it } from "vitest";

const url = process.env["CONTENT_TEST_URL"];
const key = process.env["CONTENT_TEST_KEY"];
const token = process.env["CONTENT_TEST_TOKEN"];
const role = process.env["CONTENT_TEST_ROLE"];
describe.skipIf(!url || !key || !token || !role)("Saved course content access", () => {
  it("keeps course materials tied to the actual signed-in account", async () => {
    if (!url || !key || !token) throw new Error("Missing content test configuration");
    const response = await fetch(`${url}/rest/v1/learning_lessons?course_id=eq.a4170ce4-0d73-4f7d-86f3-e3603b1eb945&select=week_number,full_content&order=week_number`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
    });
    expect(response.ok).toBe(true);
    const rows = await response.json() as { week_number: number; full_content: { week_no: number; activities: unknown[] } }[];
    if (role === "teacher") {
      expect(rows).toHaveLength(12);
      expect(rows.map((row) => row.week_number)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
      expect(rows.flatMap((row) => row.full_content.activities)).toHaveLength(56);
    } else {
      // The existing demo student has no enrollment in Curiosity Launch.
      expect(role).toBe("student");
      expect(rows).toEqual([]);
    }
  });
});
import { describe, expect, it } from "vitest";

const url = process.env["COMPASS_TEST_URL"];
const key = process.env["COMPASS_TEST_KEY"];
const token = process.env["COMPASS_TEST_TOKEN"];
const enrolled = process.env["COMPASS_TEST_ENROLLED"];
const standalone = process.env["COMPASS_TEST_STANDALONE"];
const answers = Object.fromEntries(["exploration", "persistence", "challenge", "questions", "perspective", "experiential", "tools"].map((d) => [d, [3, 3, 3, 3]]));
async function rpc(name: string, body: object) {
  if (!url || !key || !token) throw new Error("Missing live test configuration");
  return fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
describe.skipIf(!token || !enrolled || !standalone)("live Compass retake enforcement", () => {
  it("rejects an enrolled retake before three months even when the UI is bypassed", async () => {
    const r = await rpc("submit_compass", { _student_id: enrolled, _respondent: "student", _answers: answers });
    expect(r.ok).toBe(false);
    expect((await r.json() as { message: string }).message).toContain("Next retake available on");
  });
  it("requires another $15 after the one paid retake result has been saved", async () => {
    const r = await rpc("submit_compass", { _student_id: standalone, _respondent: "student", _answers: answers });
    expect(r.ok).toBe(false);
    expect((await r.json() as { message: string }).message).toBe("Pay $15 for one Compass retake before continuing");
  });
  it("keeps parent-observer eligibility separate from the child's self-report", async () => {
    const r = await rpc("compass_access", { _student_id: enrolled, _respondent: "parent" });
    expect(r.ok).toBe(true);
    expect(await r.json()).toMatchObject({ allowed: true, enrolled: true, latest: null });
  });
});
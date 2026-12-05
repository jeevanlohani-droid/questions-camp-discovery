import { beforeAll, describe, expect, it } from "vitest";

const configuration = process.env["ROLE_TEST_ACCOUNTS"];
const url = process.env["ROLE_TEST_URL"] ?? "";
const key = process.env["ROLE_TEST_KEY"] ?? "";
const sessions = new Map<string, string>();
async function request(role: string, path: string, body?: unknown) {
  const token = sessions.get(role);
  if (!token) throw new Error("Pricing test session missing");
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe.skipIf(!configuration)("saved pricing permissions", () => {
  beforeAll(async () => {
    const accounts = JSON.parse(configuration ?? "[]") as { role: string; email: string; password: string }[];
    for (const account of accounts) {
      const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: "POST", headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ email: account.email, password: account.password }),
      });
      if (!r.ok) throw new Error("Pricing demo sign-in failed");
      const session = await r.json() as { access_token: string };
      sessions.set(account.role, session.access_token);
    }
  }, 30000);
  it.each(["parent", "teacher", "center"])("rejects %s edits to official tier prices", async (role) => {
    const response = await request(role, "rpc/admin_set_program_price", { _level_number: 1, _modality: "online", _monthly_cents: 8500 });
    expect(response.ok).toBe(false);
    expect((await response.json() as { message: string }).message).toBe("Administrator access required");
  });
  it("saves an administrator's tier edit and refreshes all matching listings atomically", async () => {
    const path = "program_pricing?select=monthly_cents&level_number=eq.1&modality=eq.in_person";
    const originalResponse = await request("admin", path);
    const original = (await originalResponse.json() as { monthly_cents: number }[])[0];
    if (!original) throw new Error("Original pricing tier missing");
    try {
      const response = await request("admin", "rpc/admin_set_program_price", { _level_number: 1, _modality: "in_person", _monthly_cents: 12500 });
      expect(response.ok).toBe(true);
      expect(await (await request("admin", path)).json()).toEqual([{ monthly_cents: 12500 }]);
      const listings = await (await request("admin", "listings?select=price_cents,course:courses!inner(level_number)&course.level_number=eq.1&format=eq.in_person")).json() as { price_cents: number }[];
      expect(listings.length).toBeGreaterThan(0);
      expect(listings.every((l) => l.price_cents === 12500)).toBe(true);
    } finally {
      const restored = await request("admin", "rpc/admin_set_program_price", { _level_number: 1, _modality: "in_person", _monthly_cents: original.monthly_cents });
      if (!restored.ok) throw new Error("Pricing test could not restore original amount");
    }
  });
});
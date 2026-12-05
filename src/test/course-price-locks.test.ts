import { describe, expect, it, vi } from "vitest";
const { subscriptions, recorded, finished, expire, rows } = vi.hoisted(() => ({ subscriptions: { update: vi.fn(), retrieve: vi.fn() }, recorded: vi.fn(), finished: vi.fn(), expire: vi.fn(), rows: vi.fn() }));
vi.mock("@/lib/stripe.server", () => ({ createStripeClient: () => ({ subscriptions, prices: { list: async () => ({ data: [{ id: "price_old", product: "prod_course", livemode: false, tax_behavior: "unspecified" }] }), create: async () => ({ id: "price_new", active: true, currency: "usd", unit_amount: 12500, recurring: { interval: "month", interval_count: 1 }, livemode: false }) }, checkout: { sessions: { retrieve: async () => ({ status: "complete", livemode: false, subscription: "sub_existing" }), expire } } }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => table === "program_pricing" ? { select: () => ({ eq: () => ({ eq: () => ({ single: async () => ({ data: { sandbox_stripe_price_id: null } }) }) }) }) } : table === "course_price_changes" ? { update: () => ({ eq: recorded.mockResolvedValue({ error: null }) }) } : { select: () => { const q = { eq: () => q, is: () => q, order: () => q, range: rows.mockResolvedValue({ data: [{ stripe_session_id: "cs_existing", stripe_subscription_id: "sub_existing" }], error: null }) }; return q; } },
  rpc: finished.mockResolvedValue({ error: null }),
} }));
import { applyTestCoursePrice } from "@/lib/course-prices.server";
describe("course price stays locked until course end", () => {
  it("changes the new-enrolment price without any existing subscription read or write", async () => {
    const result = await applyTestCoursePrice({ id: "change", level_number: 2, modality: "in_person", monthly_cents: 12500, stripe_price_id: null });
    expect(result.priceId).toBe("price_new");
    expect(subscriptions.update).not.toHaveBeenCalled();
    expect(subscriptions.retrieve).not.toHaveBeenCalled();
    expect(expire).not.toHaveBeenCalled();
    expect(finished).toHaveBeenCalledWith("finish_test_price_change", { _change_id: "change", _price_id: "price_new" });
  });
});

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Listing = Tables<"listings">;
export type Profile = Tables<"profiles">;
export type BookingRequest = Tables<"booking_requests">;
export type ListingWithProvider = Listing & {
  provider: Pick<Profile, "id" | "display_name" | "account_type" | "city"> | null;
  course: { level_number: number; position: number } | null;
};

export const CATEGORIES = [
  { value: "stem", label: "STEM & Science" },
  { value: "arts", label: "Arts & Crafts" },
  { value: "music", label: "Music" },
  { value: "sports", label: "Sports & Outdoors" },
  { value: "languages", label: "Languages" },
  { value: "academics", label: "Academics & Tutoring" },
  { value: "coding", label: "Coding" },
  { value: "other", label: "Other" },
] as const;

export const FORMATS = [
  { value: "in_person", label: "In-Person" },
  { value: "online", label: "Virtual" },
  { value: "hybrid", label: "Hybrid" },
] as const;

export const PRICE_UNITS = [
  { value: "total", label: "total" },
  { value: "session", label: "per session" },
  { value: "week", label: "per week" },
  { value: "month", label: "per month" },
] as const;

export const ACCOUNT_TYPES = [
  { value: "family", label: "Family" },
  { value: "teacher", label: "Teacher" },
  { value: "center", label: "Learning center" },
] as const;

export function labelFor(
  list: readonly { value: string; label: string }[],
  v: string | null | undefined,
) {
  return list.find((x) => x.value === v)?.label ?? v ?? "";
}

export function formatPrice(cents: number | null, unit: string, months?: number | null) {
  if (cents == null) return "Contact us for pricing";
  if (cents === 0) return "Free";
  const amount = (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
  if (unit === "month" && months) return `${amount}/month · ${months} months`;
  return unit === "total" ? amount : `${amount} ${labelFor(PRICE_UNITS, unit)}`;
}

export function formatAges(min: number | null, max: number | null) {
  if (min == null && max == null) return "All ages";
  if (min != null && max != null) return `Ages ${min}–${max}`;
  return min != null ? `Ages ${min}+` : `Up to age ${max}`;
}

export function formatDates(start: string | null, end: string | null) {
  const f = (d: string) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if (start && end) return `${f(start)} – ${f(end)}`;
  if (start) return `Starts ${f(start)}`;
  return "Flexible dates";
}

const LISTING_SELECT =
  "*, provider:profiles!listings_provider_id_fkey(id, display_name, account_type, city), course:courses(level_number, position)";

export type ListingFilters = { q?: string; category?: string; format?: string };

export const listingsQuery = (f: ListingFilters) =>
  queryOptions({
    queryKey: ["listings", f],
    queryFn: async () => {
      let q = supabase
        .from("listings")
        .select(LISTING_SELECT)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(60);
      if (f.category) q = q.eq("category", f.category);
      if (f.format) q = q.eq("format", f.format);
      if (f.q) {
        const term = f.q.replace(/[%,()]/g, " ").trim();
        if (term)
          q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%,location.ilike.%${term}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as ListingWithProvider[];
    },
  });

export const listingQuery = (id: string) =>
  queryOptions({
    queryKey: ["listing", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select(LISTING_SELECT)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as ListingWithProvider | null) ?? null;
    },
  });

export const authUserQuery = queryOptions({
  queryKey: ["auth-user"],
  queryFn: async () => {
    if (typeof window === "undefined") return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
  },
  staleTime: Infinity,
});

export const myProfileQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

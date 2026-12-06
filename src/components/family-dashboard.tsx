import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FamilyPanel } from "@/components/family-panel";
import { ParentWeeklyLearning } from "@/components/parent-weekly-learning";
import { ParentConsentControls } from "@/components/learning-safeguards";
import { CourseRenewalControls } from "@/components/course-renewal-controls";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_TYPES, formatDates, myProfileQuery, type BookingRequest } from "@/lib/marketplace";
import type { ParentSection } from "@/lib/portal-navigation";

type ReqRow = BookingRequest & {
  listing: { id: string; title: string; start_date: string | null; end_date: string | null } | null;
};

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  accepted: "default",
  declined: "destructive",
  cancelled: "outline",
};

export function FamilyDashboard({
  userId,
  section = "home",
}: {
  userId: string;
  section?: ParentSection;
}) {
  const { data: profile } = useQuery(myProfileQuery(userId));
  const isProvider = profile ? profile.account_type !== "family" : false;
  return (
    <div className="portal-page family-workspace">
      <div className="portal-heading">
        <h1>
          {section === "home"
            ? `Welcome${profile?.display_name ? `, ${profile.display_name}` : ""}`
            : section === "children"
              ? "Your children's progress"
              : section === "athome"
                ? "Do it together"
                : section === "requests"
                  ? "Enrolments & requests"
                  : "Settings"}
        </h1>
        <p>
          {section === "home"
            ? "All your children's learning in one place."
            : section === "athome"
              ? "Short activities to extend this week's thinking at home."
              : section === "requests"
                ? "Your courses, booking requests and next-course choices."
                : section === "children"
                  ? "Their courses, Curiosity Profiles and Journeys."
                  : "Your Questions Camp family account."}
        </p>
      </div>
      {profile && (
        <>
          {(section === "home" || section === "children") && <><ParentWeeklyLearning userId={userId}/><FamilyPanel userId={userId} /></>}
          {section === "home" && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/parent/$section" params={{ section: "athome" }}>
                  At-home activities
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/">Browse courses</Link>
              </Button>
            </div>
          )}
          {section === "athome" && <><ParentWeeklyLearning userId={userId} atHome/><AtHomeActivities /></>}
          {section === "requests" && (
            <>
              <CourseRenewalControls userId={userId} />
              <Sent userId={userId} />
              {isProvider && (
                <>
                  <h2 className="mt-6 font-bold">Incoming requests</h2>
                  <Incoming userId={userId} />
                  <h2 className="mt-6 font-bold">My listings</h2>
                  <MyListings userId={userId} />
                </>
              )}
            </>
          )}
          {section === "settings" && <><ParentConsentControls userId={userId} /><ProfileForm userId={userId} /></>}
        </>
      )}
    </div>
  );
}

function AtHomeActivities() {
  return (
    <div className="space-y-4">
      {[
        [
          "Spot the claim at dinner",
          "Over a meal, find one claim from an ad or a show. Ask: ‘Could we check that?’ Decide together if it's a claim or proof.",
        ],
        [
          "Three-checks challenge",
          "Next time your child says ‘everyone knows that’, gently ask the three checks: can we check it? would they really know? is there more than one?",
        ],
        [
          "Your child's project",
          "Ask your child what they're investigating this term — and offer to help find one thing to check.",
        ],
      ].map(([title, copy]) => (
        <article className="rounded-lg border border-border bg-card p-5" key={title}>
          <h2 className="mb-2 text-base font-bold">{title}</h2>
          <p>{copy}</p>
        </article>
      ))}
    </div>
  );
}

function useRequests(column: "family_id" | "provider_id", userId: string) {
  return useQuery({
    queryKey: ["my-requests", column, userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("booking_requests")
        .select("*, listing:listings(id, title, start_date, end_date)")
        .eq(column, userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as ReqRow[];
    },
  });
}

function useUpdateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; status: string; provider_note?: string }) => {
      const { error } = await supabase.from("booking_requests").update(v).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-requests"] });
      toast.success("Updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
      {children}
    </div>
  );
}

function Incoming({ userId }: { userId: string }) {
  const { data, isPending } = useRequests("provider_id", userId);
  const update = useUpdateRequest();
  if (isPending) return <p className="mt-6 text-muted-foreground">Loading…</p>;
  if (!data?.length)
    return <Empty>No requests yet. Once families request a spot, they'll appear here.</Empty>;
  return (
    <ul className="mt-6 space-y-3">
      {data.map((r) => (
        <li key={r.id} className="rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">
                {r.child_name}
                {r.child_age != null && `, age ${r.child_age}`}
              </p>
              <p className="text-sm text-muted-foreground">
                for {r.listing?.title ?? "a listing"} ·{" "}
                <a className="text-primary underline" href={`mailto:${r.contact_email}`}>
                  {r.contact_email}
                </a>
              </p>
              {r.message && <p className="mt-2 text-sm">"{r.message}"</p>}
            </div>
            <Badge variant={statusVariant[r.status] ?? "outline"} className="capitalize">
              {r.status}
            </Badge>
          </div>
          {r.status === "pending" && (
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: r.id, status: "accepted" })}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: r.id, status: "declined" })}
              >
                Decline
              </Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Sent({ userId }: { userId: string }) {
  const { data, isPending } = useRequests("family_id", userId);
  const update = useUpdateRequest();
  if (isPending) return <p className="mt-6 text-muted-foreground">Loading…</p>;
  if (!data?.length)
    return (
      <Empty>
        You haven't requested anything yet.{" "}
        <Link to="/" className="text-primary underline">
          Browse classes & camps
        </Link>
        .
      </Empty>
    );
  return (
    <ul className="mt-6 space-y-3">
      {data.map((r) => (
        <li
          key={r.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5"
        >
          <div className="min-w-0">
            {r.listing ? (
              <Link
                to="/listings/$id"
                params={{ id: r.listing.id }}
                className="font-semibold hover:text-primary"
              >
                {r.listing.title}
              </Link>
            ) : (
              <span className="font-semibold">Listing removed</span>
            )}
            <p className="text-sm text-muted-foreground">
              For {r.child_name} ·{" "}
              {r.listing ? formatDates(r.listing.start_date, r.listing.end_date) : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={statusVariant[r.status] ?? "outline"} className="capitalize">
              {r.status}
            </Badge>
            {(r.status === "pending" || r.status === "accepted") && (
              <Button
                size="sm"
                variant="ghost"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: r.id, status: "cancelled" })}
              >
                Cancel
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function MyListings({ userId }: { userId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ["my-listings", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("id, title, status, start_date, end_date")
        .eq("provider_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });
  if (isPending) return <p className="mt-6 text-muted-foreground">Loading…</p>;
  if (!data?.length)
    return (
      <Empty>
        No listings yet.{" "}
        <Link to="/manage/new" className="text-primary underline">
          Create your first one
        </Link>
        .
      </Empty>
    );
  return (
    <ul className="mt-6 space-y-3">
      {data.map((l) => (
        <li
          key={l.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5"
        >
          <div className="min-w-0">
            <p className="font-semibold">{l.title}</p>
            <p className="text-sm text-muted-foreground">{formatDates(l.start_date, l.end_date)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={l.status === "published" ? "default" : "outline"}
              className="capitalize"
            >
              {l.status}
            </Badge>
            {l.status === "published" && (
              <Button size="sm" variant="ghost" asChild>
                <Link to="/listings/$id" params={{ id: l.id }}>
                  View
                </Link>
              </Button>
            )}
            <Button size="sm" variant="outline" asChild>
              <Link to="/manage/$id" params={{ id: l.id }}>
                Edit
              </Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ProfileForm({ userId }: { userId: string }) {
  const { data: p } = useQuery(myProfileQuery(userId));
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (v: {
      display_name: string;
      account_type: string;
      city: string | null;
      bio: string | null;
    }) => {
      const { error } = await supabase.from("profiles").update(v).eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success("Profile saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!p) return null;
  return (
    <form
      className="mt-6 max-w-lg space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const s = (k: string) => String(fd.get(k) ?? "").trim();
        save.mutate({
          display_name: s("display_name"),
          account_type: s("account_type"),
          city: s("city") || null,
          bio: s("bio") || null,
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="display_name">Display name</Label>
        <Input id="display_name" name="display_name" required defaultValue={p.display_name} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="account_type">Account type</Label>
        <select
          id="account_type"
          name="account_type"
          defaultValue={p.account_type}
          className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
        >
          {ACCOUNT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="city">City</Label>
        <Input id="city" name="city" defaultValue={p.city ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bio">About</Label>
        <Textarea id="bio" name="bio" rows={4} defaultValue={p.bio ?? ""} />
      </div>
      <Button type="submit" disabled={save.isPending}>
        Save profile
      </Button>
    </form>
  );
}

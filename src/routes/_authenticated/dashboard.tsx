import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FamilyPanel } from "@/components/family-panel";
import { CourseRenewalControls } from "@/components/course-renewal-controls";
import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_TYPES, formatDates, myProfileQuery, type BookingRequest } from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — QuestionsCamp Marketplace" },
      { name: "description", content: "Your requests and listings." },
      { property: "og:title", content: "Dashboard — QuestionsCamp" },
      { property: "og:description", content: "Your requests and listings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type ReqRow = BookingRequest & {
  listing: { id: string; title: string; start_date: string | null; end_date: string | null } | null;
};

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  accepted: "default",
  declined: "destructive",
  cancelled: "outline",
};

function Dashboard() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useQuery(myProfileQuery(user.id));
  const isProvider = profile ? profile.account_type !== "family" : false;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold">
            Hi{profile?.display_name ? `, ${profile.display_name}` : ""}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {profile ? ACCOUNT_TYPES.find((t) => t.value === profile.account_type)?.label : ""}{" "}
            account
          </p>
        </div>
        <Button asChild>
          <Link to="/manage/new">New listing</Link>
        </Button>
      </div>
      {profile && (
        <Tabs defaultValue="children" className="mt-8">
          <TabsList className="flex h-auto flex-wrap justify-start">
            <TabsTrigger value="children">My children</TabsTrigger>
            {isProvider && <TabsTrigger value="incoming">Incoming requests</TabsTrigger>}
            {isProvider && <TabsTrigger value="listings">My listings</TabsTrigger>}
            <TabsTrigger value="sent">My requests</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>
          <TabsContent value="children">
            <FamilyPanel userId={user.id} />
          </TabsContent>
          {isProvider && (
            <TabsContent value="incoming">
              <Incoming userId={user.id} />
            </TabsContent>
          )}
          {isProvider && (
            <TabsContent value="listings">
              <MyListings userId={user.id} />
            </TabsContent>
          )}
          <TabsContent value="sent">
            <CourseRenewalControls userId={user.id} />
            <Sent userId={user.id} />
          </TabsContent>
          <TabsContent value="profile">
            <ProfileForm userId={user.id} />
          </TabsContent>
        </Tabs>
      )}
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
        <Link to="/listings" className="text-primary underline">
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

function ProfileForm({ userId }: { userId: string }) {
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

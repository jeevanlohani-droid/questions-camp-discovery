import { createFileRoute, Link, notFound, ClientOnly } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { CalendarDays, Clock, MapPin, Users, Armchair } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { studentsQuery } from "@/lib/role-data";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmbeddedCheckoutPanel } from "@/components/embedded-checkout";
import { createCourseCheckout } from "@/lib/payments.functions";
import { parentAgreementQuery } from "@/lib/parent-agreement";
import { ParentAgreementStep } from "@/components/parent-agreement";
import { coursePriceId, qcCardCheckoutAllowed, storedCourseTier } from "@/lib/pricing";
import { courseArtwork } from "@/lib/brand";
import { programPricesQuery } from "@/lib/course-catalogue";
import { getStripeEnvironment, paymentsConfigured } from "@/lib/stripe";
import {
  ACCOUNT_TYPES,
  CATEGORIES,
  FORMATS,
  authUserQuery,
  formatAges,
  formatDates,
  formatPrice,
  labelFor,
  listingQuery,
} from "@/lib/marketplace";

export const Route = createFileRoute("/listings/$id")({
  validateSearch: (search: Record<string, unknown>): { child?: string } => typeof search["child"] === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search["child"]) ? { child: search["child"] } : {},
  loader: async ({ context, params }) => {
    const l = await context.queryClient.ensureQueryData(listingQuery(params.id));
    if (!l) throw notFound();
    return { title: l.title, description: l.description.slice(0, 160) };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — QuestionsCamp Marketplace` },
          { name: "description", content: loaderData.description || loaderData.title },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.description || loaderData.title },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Listing not found — QuestionsCamp" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: () => (
    <p className="p-10 text-center">Couldn't load this listing. Please refresh.</p>
  ),
  notFoundComponent: () => (
    <div className="p-16 text-center">
      <h1 className="text-3xl font-semibold">Listing not found</h1>
      <p className="mt-2 text-muted-foreground">It may have been closed or removed.</p>
      <Button asChild className="mt-4">
        <Link to="/">Browse courses</Link>
      </Button>
    </div>
  ),
  component: ListingPage,
});

function ListingPage() {
  const { id } = Route.useParams();
  const { child } = Route.useSearch();
  const { data: l } = useSuspenseQuery(listingQuery(id));
  const { data: prices } = useSuspenseQuery(programPricesQuery);
  if (!l) return null;
  const tier = l.course ? storedCourseTier(prices, l.course.level_number, l.format) : null;
  const artwork = courseArtwork(l.course);
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_380px]">
      <article>
        <img src={artwork.src} alt={artwork.alt} className="mb-6 aspect-[2/1] w-full rounded-xl object-cover" />
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{labelFor(CATEGORIES, l.category)}</Badge>
          <Badge variant="outline">{labelFor(FORMATS, l.format)}</Badge>
        </div>
        <h1 className="mt-3 text-4xl font-semibold leading-tight">{l.title}</h1>
        <p className="mt-2 text-muted-foreground">
          Offered by{" "}
          <span className="font-medium text-foreground">
            {l.provider?.display_name || "Provider"}
          </span>
          {l.provider && ` · ${labelFor(ACCOUNT_TYPES, l.provider.account_type)}`}
          {l.provider?.city && ` · ${l.provider.city}`}
        </p>
        <dl className="mt-6 grid gap-3 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-2">
          <Fact icon={Users} label="Ages" value={formatAges(l.age_min, l.age_max)} />
          <Fact icon={CalendarDays} label="Dates" value={formatDates(l.start_date, l.end_date)} />
          {l.schedule && <Fact icon={Clock} label="Schedule" value={l.schedule} />}
          {l.location && <Fact icon={MapPin} label="Location" value={l.location} />}
          {l.capacity && <Fact icon={Armchair} label="Spots" value={String(l.capacity)} />}
        </dl>
        <div className="mt-8 whitespace-pre-line leading-relaxed">
          {l.description || "No description yet."}
        </div>
      </article>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <p className="text-2xl font-semibold text-primary">
            {formatPrice(tier?.monthlyCents ?? l.price_cents, l.price_unit, tier?.months ?? l.billing_months)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {!!l.course && !!coursePriceId(l.course.level_number, l.format) && qcCardCheckoutAllowed(l.format, l.provider?.account_type === "center")
              ? "Enrol and pay securely online, or send a request and arrange payment with the provider."
              : "Send a request — the provider confirms and arranges payment with you directly."}
          </p>
          <ClientOnly
            fallback={<p className="mt-5 text-sm text-muted-foreground">Loading request form…</p>}
          >
            <RequestForm
              listingId={l.id}
              providerId={l.provider_id}
              open={l.status === "published"}
              payable={!!l.course && !!coursePriceId(l.course.level_number, l.format) && qcCardCheckoutAllowed(l.format, l.provider?.account_type === "center")}
              selectedChildId={child}
            />
          </ClientOnly>
        </div>
      </aside>
    </div>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
      <div>
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="font-medium">{value}</dd>
      </div>
    </div>
  );
}

function RequestForm({
  listingId,
  providerId,
  open,
  payable,
  selectedChildId,
}: {
  listingId: string;
  providerId: string;
  open: boolean;
  payable: boolean;
  selectedChildId?: string | undefined;
}) {
  const canPay = payable && paymentsConfigured();
  const startCheckout = useServerFn(createCourseCheckout);
  const [checkoutFor, setCheckoutFor] = useState<string | null>(null);
  const payNext = useRef(false);
  const { data: user, isPending } = useQuery(authUserQuery);
  const children = useQuery({ ...studentsQuery(user?.id ?? "", true), enabled: !!user });
  const [childId, setChildId] = useState(selectedChildId ?? "");
  const selectedChild = children.data?.find((s) => s.id === childId);
  const qc = useQueryClient();
  const [sent, setSent] = useState(false);
  const agreement = useQuery({ ...parentAgreementQuery(childId), enabled: !!childId });
  const addChild = useMutation({
    mutationFn: async (v: { name: string; age: number | null }) => {
      if (!user) throw new Error("Sign in required");
      const id = crypto.randomUUID();
      const r = await supabase.from("student_records").insert({ id, parent_id: user.id, name: v.name, age: v.age });
      if (r.error) throw r.error;
      return id;
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries();
      setChildId(id);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const mutation = useMutation({
    mutationFn: async (v: {
      child_name: string;
      child_age: number | null;
      contact_email: string;
      message: string;
      student_record_id: string | null;
    }) => {
      if (!user) throw new Error("Sign in required");
      const { data, error } = await supabase
        .from("booking_requests")
        .insert({ ...v, listing_id: listingId, family_id: user.id, provider_id: providerId })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      setSent(true);
      qc.invalidateQueries();
      if (payNext.current) setCheckoutFor(id);
      else toast.success("Request sent!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!open)
    return <p className="mt-4 text-sm font-medium">This listing isn't accepting requests.</p>;
  if (isPending) return null;
  if (!user)
    return (
      <Button asChild className="mt-5 w-full">
        <Link to="/auth">Sign in to request a spot</Link>
      </Button>
    );
  if (user.id === providerId)
    return (
      <Button asChild variant="outline" className="mt-5 w-full">
        <Link to="/manage/$id" params={{ id: listingId }}>
          Edit your listing
        </Link>
      </Button>
    );
  const checkoutDialog = (
    <Dialog open={!!checkoutFor} onOpenChange={(o) => !o && setCheckoutFor(null)}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enrol and pay</DialogTitle>
          <DialogDescription>Your spot request is saved. Complete payment to confirm your enrolment.</DialogDescription>
        </DialogHeader>
        {checkoutFor && (
          <EmbeddedCheckoutPanel
            fetchSecret={async () => {
              const r = await startCheckout({ data: { bookingRequestId: checkoutFor, environment: getStripeEnvironment(), returnUrl: `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}` } });
              if ("error" in r) { toast.error(r.error); throw new Error(r.error); }
              return r.clientSecret;
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );

  if (sent)
    return (<>{checkoutDialog}
      <div className="mt-5 rounded-lg bg-secondary p-4 text-sm">
        <p className="font-medium">Your request is in.</p>
        <p className="mt-1 text-muted-foreground">
          Track its status on your{" "}
          <Link to="/dashboard" className="text-primary underline">
            dashboard
          </Link>
          .
        </p>
      </div></>
    );

  if (!selectedChild)
    return (
      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const age = String(fd.get("child_age") ?? "");
          addChild.mutate({ name: String(fd.get("child_name") ?? "").trim(), age: age ? Number(age) : null });
        }}
      >
        <p className="text-sm font-medium">Who are you enrolling?</p>
        {!!children.data?.length && (
          <div className="space-y-1.5">
            <Label htmlFor="student_record_id">Child</Label>
            <select
              id="student_record_id"
              value={childId}
              onChange={(e) => setChildId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-card px-3"
            >
              <option value="">Add a new child below</option>
              {children.data.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="child_name">Child's first name</Label>
          <Input id="child_name" name="child_name" required minLength={1} maxLength={80} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="child_age">Child's age</Label>
          <Input id="child_age" name="child_age" type="number" min={0} max={99} />
        </div>
        <Button type="submit" className="w-full" disabled={addChild.isPending}>
          {addChild.isPending ? "Saving…" : "Add child & continue"}
        </Button>
      </form>
    );

  if (agreement.isPending) return <p className="mt-5 text-sm text-muted-foreground">Checking agreement…</p>;
  if (!agreement.data)
    return (
      <>
        {!!children.data?.length && (
          <div className="mt-5 space-y-1.5">
            <Label htmlFor="student_record_id">Child</Label>
            <select id="student_record_id" value={childId} onChange={(e) => setChildId(e.target.value)} className="h-9 w-full rounded-md border border-input bg-card px-3">
              <option value="">Add a new child</option>
              {children.data.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
            </select>
          </div>
        )}
        <ParentAgreementStep studentId={selectedChild.id} childName={selectedChild.name} />
      </>
    );

  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        mutation.mutate({
          student_record_id: selectedChild.id,
          child_name: selectedChild.name,
          child_age: selectedChild.age ?? null,
          contact_email: String(fd.get("contact_email") ?? "").trim(),
          message: String(fd.get("message") ?? "").trim(),
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="student_record_id">Child</Label>
        <select id="student_record_id" value={childId} onChange={(e) => setChildId(e.target.value)} className="h-9 w-full rounded-md border border-input bg-card px-3">
          <option value="">Add a new child</option>
          {children.data?.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
        </select>
      </div>
      <p className="text-xs text-muted-foreground">
        Parental Agreement signed by {agreement.data.signed_name} on {new Date(agreement.data.signed_at).toLocaleDateString()}.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="contact_email">Contact email</Label>
        <Input id="contact_email" name="contact_email" type="email" required defaultValue={user.email ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="message">Message (optional)</Label>
        <Textarea id="message" name="message" rows={3} placeholder="Anything the teacher should know?" />
      </div>
      {canPay && (
        <p className="text-xs text-muted-foreground">Your monthly price is locked for this course. In test mode, the next course auto-starts at its then-current price with the same provider and modality; you can cancel the next course from My requests. Unavailable courses pause without charging.</p>
      )}
      {!canPay && (
        <p className="text-xs text-muted-foreground">No card payment here — the center or provider confirms your spot and bills you directly.</p>
      )}
      {canPay && (
        <Button type="submit" className="w-full" disabled={mutation.isPending} onClick={() => (payNext.current = true)}>
          {mutation.isPending && payNext.current ? "Preparing checkout…" : "Enrol & pay"}
        </Button>
      )}
      <Button type="submit" variant={canPay ? "outline" : "default"} className="w-full" disabled={mutation.isPending} onClick={() => (payNext.current = false)}>
        {mutation.isPending && !payNext.current ? "Sending…" : canPay ? "Request a spot (pay later)" : "Request a spot"}
      </Button>
    </form>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ListingForm, type ListingInput } from "@/components/listing-form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/manage/$id")({
  head: () => ({
    meta: [
      { title: "Edit listing — QuestionsCamp Marketplace" },
      { name: "description", content: "Edit your listing." },
      { property: "og:title", content: "Edit listing — QuestionsCamp" },
      { property: "og:description", content: "Edit your listing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EditListing,
});

function EditListing() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isPending } = useQuery({
    queryKey: ["own-listing", id],
    queryFn: async () => {
      const roles = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      let q = supabase.from("listings").select("*").eq("id", id);
      if (!roles.data?.some((r) => r.role === "admin")) q = q.eq("provider_id", user.id);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const done = () => {
    qc.invalidateQueries();
    qc.invalidateQueries({ queryKey: ["listing", id] });
    qc.invalidateQueries({ queryKey: ["own-listing", id] });
    qc.invalidateQueries({ queryKey: ["my-listings"] });
    navigate({ to: "/dashboard" });
  };
  const save = useMutation({
    mutationFn: async (v: ListingInput) => {
      const { error } = await supabase
        .from("listings")
        .update({ ...v, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Listing updated");
      done();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Listing deleted");
      done();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isPending) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (!data)
    return (
      <div className="p-16 text-center">
        <h1 className="text-3xl font-semibold">Listing not found</h1>
        <Button asChild className="mt-4">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-8 text-4xl font-semibold">Edit listing</h1>
      <ListingForm
        initial={data}
        submitLabel="Save changes"
        submitting={save.isPending}
        onSubmit={(v) => save.mutate(v)}
      />
      <div className="mt-10 border-t border-border pt-6">
        <Button
          variant="destructive"
          disabled={remove.isPending || data.provider_id !== user.id}
          onClick={() => {
            if (confirm("Delete this listing and all its requests?")) remove.mutate();
          }}
        >
          Delete listing
        </Button>
      </div>
    </div>
  );
}

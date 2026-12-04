import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ListingForm, type ListingInput } from "@/components/listing-form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/manage/new")({
  head: () => ({
    meta: [
      { title: "New listing — QuestionsCamp Marketplace" },
      { name: "description", content: "List a class or camp." },
      { property: "og:title", content: "New listing — QuestionsCamp" },
      { property: "og:description", content: "List a class or camp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewListing,
});

function NewListing() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: async (v: ListingInput) => {
      const { data, error } = await supabase
        .from("listings")
        .insert({ ...v, provider_id: user.id })
        .select("id")
        .single();
      if (error) throw error;
      // Listing owners act as providers.
      await supabase
        .from("profiles")
        .update({ account_type: "teacher" })
        .eq("id", user.id)
        .eq("account_type", "family");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries();
      qc.invalidateQueries({ queryKey: ["my-listings"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Listing saved");
      navigate({ to: "/dashboard" });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-4xl font-semibold">List a class or camp</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        Families will see this and can send you a request.
      </p>
      <ListingForm
        submitLabel="Save listing"
        submitting={create.isPending}
        onSubmit={(v) => create.mutate(v)}
      />
    </div>
  );
}

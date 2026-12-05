import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { programPricesQuery } from "@/lib/course-catalogue";
import { monthlyCentsFromInput } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CoursePriceEditor({ level, courseName }: { level: number; courseName: string }) {
  const { data: prices } = useSuspenseQuery(programPricesQuery);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async ({ modality, value }: { modality: string; value: string }) => {
      const cents = monthlyCentsFromInput(value);
      const r = await supabase.rpc("admin_set_program_price", { _level_number: level, _modality: modality, _monthly_cents: cents });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: async () => { await qc.invalidateQueries(); toast.success("Catalogue price saved. Stripe prices are unchanged."); },
    onError: (e: Error) => toast.error(e.message),
  });
  return <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
    {prices.filter((p) => p.level_number === level).map((p) => {
      const mode = p.modality === "online" ? "Virtual" : "In-Person";
      const id = `price-${level}-${p.modality}-${courseName.replace(/[^a-z0-9]/gi, "-")}`;
      return <form key={`${p.modality}-${p.monthly_cents}`} className="space-y-2" onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ modality: p.modality, value: String(new FormData(e.currentTarget).get("price") ?? "") });
      }}>
        <Label htmlFor={id}>{mode} · L{level} monthly price (USD)</Label>
        <div className="flex items-center gap-2"><Input id={id} name="price" type="number" min="0.01" step="0.01" required defaultValue={p.monthly_cents / 100} aria-label={`${mode} monthly price for ${courseName}`} /><Button variant="outline" size="sm" disabled={save.isPending} type="submit">Save price</Button></div>
        <p className="text-xs text-muted-foreground">{p.months} months · shared by all L{level} {mode} courses</p>
      </form>;
    })}
  </div>;
}
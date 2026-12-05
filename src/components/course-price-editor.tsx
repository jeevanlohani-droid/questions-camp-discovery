import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { changeTestCoursePrice } from "@/lib/course-prices.functions";
import { PRICE_CHANGE_CONFIRMATION } from "@/lib/course-billing";
import { getStripeEnvironment, paymentsConfigured } from "@/lib/stripe";
import { programPricesQuery } from "@/lib/course-catalogue";
import { monthlyCentsFromInput } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export function CoursePriceEditor({ level, courseName }: { level: number; courseName: string }) {
  const { data: prices } = useSuspenseQuery(programPricesQuery);
  const qc = useQueryClient();
  const changePrice = useServerFn(changeTestCoursePrice);
  const [confirmation, setConfirmation] = useState<{ modality: "online" | "in_person"; value: string } | null>(null);
  const [savedMessage, setSavedMessage] = useState("");
  const testMode = paymentsConfigured() && getStripeEnvironment() === "sandbox";
  const save = useMutation({
    mutationFn: async ({ modality, value }: { modality: "online" | "in_person"; value: string }) => {
      const cents = monthlyCentsFromInput(value);
      if (!testMode) throw new Error("Price changes are available in test mode only. Live Stripe is unchanged.");
      const r = await changePrice({ data: { level, modality, monthlyCents: cents, environment: "sandbox" } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      const message = PRICE_CHANGE_CONFIRMATION;
      setSavedMessage(message); toast.success(message, { duration: 10000 });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
    {savedMessage && <p role="status" className="text-sm text-primary sm:col-span-2">{savedMessage}</p>}
    {prices.filter((p) => p.level_number === level).map((p) => {
      const mode = p.modality === "online" ? "Virtual" : "In-Person";
      const id = `price-${level}-${p.modality}-${courseName.replace(/[^a-z0-9]/gi, "-")}`;
      return <form key={`${p.modality}-${p.monthly_cents}`} className="space-y-2" onSubmit={(e) => {
        e.preventDefault();
        if (p.modality !== "online" && p.modality !== "in_person") return;
        const value = String(new FormData(e.currentTarget).get("price") ?? "");
        try { monthlyCentsFromInput(value); setConfirmation({ modality: p.modality, value }); } catch (error) { toast.error(error instanceof Error ? error.message : "Invalid price"); }
      }}>
        <Label htmlFor={id}>{mode} · L{level} monthly price (USD)</Label>
        <div className="flex items-center gap-2"><Input id={id} name="price" type="number" min="0.01" step="0.01" required defaultValue={p.monthly_cents / 100} aria-label={`${mode} monthly price for ${courseName}`} /><Button variant="outline" size="sm" disabled={save.isPending || !testMode} type="submit">Save price</Button></div>
        <p className="text-xs text-muted-foreground">{p.months} months · shared by all L{level} {mode} courses</p>
      </form>;
    })}
    <AlertDialog open={!!confirmation} onOpenChange={(open) => { if (!open) setConfirmation(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Change test monthly price to ${confirmation?.value}?</AlertDialogTitle><AlertDialogDescription>{PRICE_CHANGE_CONFIRMATION} All L{level} {confirmation?.modality === "online" ? "Virtual" : "In-Person"} courses share this price. Test payments only; live prices are unchanged.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { if (confirmation) save.mutate(confirmation); }}>Confirm test price</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
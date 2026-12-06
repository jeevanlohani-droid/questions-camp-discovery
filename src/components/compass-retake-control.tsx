import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmbeddedCheckoutPanel } from "@/components/embedded-checkout";
import { createCompassRetakeCheckout } from "@/lib/payments.functions";
import { getStripeEnvironment, paymentsConfigured } from "@/lib/stripe";
import { retakeDateLabel, type CompassAccess } from "@/lib/compass-retakes";
import type { Respondent } from "@/lib/compass";
import { CompassPaymentReview } from '@/components/compass-payment-review';

export function CompassRetakeControl({ studentId, respondent, access }: { studentId: string; respondent: Respondent; access: CompassAccess | undefined }) {
  const [open, setOpen] = useState(false);
  const start = useServerFn(createCompassRetakeCheckout);
  if (!access || access.reason === "view_only") return null;
  if (access.allowed) return <Button asChild size="sm"><Link to="/compass/take" search={{ student: studentId, version: respondent }}><RefreshCw className="size-4" />{access.latest ? access.enrolled ? "Retake Compass · Free" : "Take paid retake" : respondent === "parent" ? "Take parent version" : "Take the Compass"}</Link></Button>;
  if (access.reason === "quarterly" && access.next_date) return <div className="space-y-1"><Button disabled size="sm" variant="outline">Retake Compass · Locked</Button><p className="text-sm text-muted-foreground">Next retake available on {retakeDateLabel(access.next_date)}</p></div>;
  if (access.reason !== "payment_required") return <p className="text-sm text-muted-foreground">A $25 Compass purchase or course enrolment is needed.</p>;
  return <>
    <Button size="sm" disabled={!paymentsConfigured() || getStripeEnvironment() !== "sandbox"} onClick={() => setOpen(true)}><RefreshCw className="size-4" />Retake Compass $15</Button>
    {(!paymentsConfigured() || getStripeEnvironment() !== "sandbox") && <p className="text-sm text-muted-foreground">Paid retakes are available in test mode only for now.</p>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
      <DialogHeader><DialogTitle>Retake Curiosity Compass</DialogTitle><DialogDescription>$15 one-time · one new {respondent === "parent" ? "parent-observed" : "student self-report"} result. Test mode.</DialogDescription></DialogHeader>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}><ArrowLeft className="size-4" />Back</Button>
      {open && <CompassPaymentReview studentId={studentId}><EmbeddedCheckoutPanel fetchSecret={async () => {
        const r = await start({ data: { studentId, respondent, environment: "sandbox", returnUrl: `${window.location.origin}/checkout/return?kind=compass_retake&environment=sandbox&student=${studentId}&version=${respondent}&session_id={CHECKOUT_SESSION_ID}` } });
        if ("error" in r) throw new Error(r.error);
        return r.clientSecret;
      }} /></CompassPaymentReview>}
    </DialogContent></Dialog>
  </>;
}
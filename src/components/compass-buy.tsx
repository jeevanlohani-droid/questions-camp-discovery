import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmbeddedCheckoutPanel } from "@/components/embedded-checkout";
import { authUserQuery } from "@/lib/marketplace";
import { createCompassCheckout } from "@/lib/payments.functions";
import { getStripeEnvironment, paymentsConfigured } from "@/lib/stripe";

export function CompassBuy() {
  const { data: user } = useQuery(authUserQuery);
  const start = useServerFn(createCompassCheckout);
  const [open, setOpen] = useState(false);
  if (!paymentsConfigured())
    return <Button asChild variant="outline" className="mt-3 w-full"><a href="mailto:info@questionscamp.com?subject=Curiosity%20Compass">Request Curiosity Compass</a></Button>;
  if (!user) return <Button asChild variant="outline" className="mt-3 w-full"><Link to="/auth">Sign in to buy</Link></Button>;
  return (
    <>
      <Button className="mt-3 w-full" onClick={() => setOpen(true)}>Buy Curiosity Compass</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Curiosity Compass</DialogTitle>
            <DialogDescription>One-time payment of $25.</DialogDescription>
          </DialogHeader>
          {open && (
            <EmbeddedCheckoutPanel
              fetchSecret={async () => {
                const r = await start({ data: { environment: getStripeEnvironment(), returnUrl: `${window.location.origin}/checkout/return?kind=compass&session_id={CHECKOUT_SESSION_ID}` } });
                if ("error" in r) { toast.error(r.error); throw new Error(r.error); }
                return r.clientSecret;
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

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
import { supabase } from '@/integrations/supabase/client';
import { CompassPaymentReview } from '@/components/compass-payment-review';
import { Label } from '@/components/ui/label';

export function CompassBuy() {
  const { data: user } = useQuery(authUserQuery);
  const start = useServerFn(createCompassCheckout);
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const family = useQuery({ queryKey: ['compass-payment-children', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return [];
    const r = await supabase.from('student_records').select('id,name').or(`parent_id.eq.${user.id},user_id.eq.${user.id}`).order('name').limit(100);
    if (r.error) throw r.error;
    return r.data;
  }});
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
          {family.isPending ? <p role="status">Loading children…</p> : family.error ? <p role="alert">Could not load your children. Close and try again.</p> : !family.data?.length ? <p>Add your child in <Link to="/parent/$section" params={{ section: 'children' }} className="underline">My children</Link> before buying Compass.</p> : <>
            <Label htmlFor="compass-buy-child">Child</Label>
            <select id="compass-buy-child" className="h-10 w-full rounded-md border border-input bg-card px-3" value={studentId} onChange={e => setStudentId(e.target.value)}>
              <option value="">Choose your child</option>
              {family.data.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </>}
          {open && studentId && (
            <CompassPaymentReview key={studentId} studentId={studentId}>
            <EmbeddedCheckoutPanel
              fetchSecret={async () => {
                const r = await start({ data: { studentId, environment: getStripeEnvironment(), returnUrl: `${window.location.origin}/checkout/return?kind=compass&session_id={CHECKOUT_SESSION_ID}` } });
                if ("error" in r) { toast.error(r.error); throw new Error(r.error); }
                return r.clientSecret;
              }}
            />
            </CompassPaymentReview>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

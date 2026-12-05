import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmCompassPurchase } from "@/lib/compass.functions";
import { getStripeEnvironment } from "@/lib/stripe";

export const Route = createFileRoute("/checkout/return")({
  validateSearch: (search: Record<string, unknown>): { session_id?: string; kind?: string } => ({
    ...(typeof search["session_id"] === "string" && { session_id: search["session_id"] }),
    ...(typeof search["kind"] === "string" && { kind: search["kind"] }),
  }),
  head: () => ({ meta: [{ title: "Payment received — QuestionsCamp" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutReturn,
});

function CheckoutReturn() {
  const { session_id, kind } = Route.useSearch();
  const confirm = useServerFn(confirmCompassPurchase);
  const compass = kind === "compass" && !!session_id;
  const c = useQuery({
    queryKey: ["confirm-compass", session_id],
    enabled: compass,
    queryFn: () => confirm({ data: { sessionId: session_id ?? "", environment: getStripeEnvironment() } }),
  });
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      {session_id ? (
        <>
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden />
          <h1 className="mt-4 text-3xl font-semibold">Thank you — payment received</h1>
          {compass ? (
            <>
              <p className="mt-3 text-muted-foreground">Your Curiosity Compass is ready. Choose your child and start the questions.</p>
              <Button asChild className="mt-6" disabled={c.isLoading}><Link to="/compass">{c.isLoading ? "Unlocking…" : "Take the Curiosity Compass"}</Link></Button>
            </>
          ) : (
            <p className="mt-3 text-muted-foreground">We've emailed your receipt. Your teacher will confirm the enrolment, and you can follow it on your dashboard.</p>
          )}
        </>
      ) : (
        <h1 className="text-3xl font-semibold">No payment information found</h1>
      )}
      {!compass && <Button asChild className="mt-6"><Link to="/dashboard">Go to dashboard</Link></Button>}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmCompassPurchase } from "@/lib/compass.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export const Route = createFileRoute("/checkout/return")({
  validateSearch: (search: Record<string, unknown>): { session_id?: string; kind?: string; student?: string; version?: "student" | "parent"; environment?: "sandbox" } => ({
    ...(typeof search["session_id"] === "string" && { session_id: search["session_id"] }),
    ...(typeof search["kind"] === "string" && { kind: search["kind"] }),
    ...(typeof search["student"] === "string" && { student: search["student"] }),
    ...(search["version"] === "parent" ? { version: "parent" as const } : { version: "student" as const }),
    ...(search["environment"] === "sandbox" && { environment: "sandbox" as const }),
  }),
  head: () => ({ meta: [{ title: "Payment status — QuestionsCamp" }, { name: "description", content: "Confirm your Questions Camp payment and continue to your Compass." }, { property: "og:title", content: "Payment status — QuestionsCamp" }, { property: "og:description", content: "Confirm your Questions Camp payment." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutReturn,
});

function CheckoutReturn() {
  const { session_id, kind, student, version, environment } = Route.useSearch();
  const qc = useQueryClient();
  const confirm = useServerFn(confirmCompassPurchase);
  const compass = (kind === "compass" || kind === "compass_retake") && !!session_id;
  const c = useQuery({
    queryKey: ["confirm-compass", session_id],
    enabled: compass,
    queryFn: () => confirm({ data: { sessionId: session_id ?? "", environment: environment ?? getStripeEnvironment() } }),
    refetchInterval: (q) => q.state.data?.paid ? false : 3000,
  });
  useEffect(() => { if (c.data?.paid) { qc.invalidateQueries({ queryKey: ["compass"] }); qc.invalidateQueries({ queryKey: ["compass-home"] }); } }, [c.data?.paid, qc]);
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      {session_id ? (
        <>
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden />
          <h1 className="mt-4 text-3xl font-semibold">{compass && !c.data?.paid ? "Confirming your payment" : "Thank you — payment received"}</h1>
          {compass ? (
            <>
              <p className="mt-3 text-muted-foreground">{c.data?.paid ? kind === "compass_retake" ? "Your paid retake is ready — one new result." : "Your Curiosity Compass is ready. Choose your child and start the questions." : "Waiting for payment confirmation. Your assessment unlocks only after payment succeeds."}</p>
              {c.data?.paid ? <Button asChild className="mt-6">{kind === "compass_retake" && student ? <Link to="/compass/take" search={{ student, version: version ?? "student" }}>Take your retake</Link> : <Link to="/compass">Take the Curiosity Compass</Link>}</Button> : <Button className="mt-6" disabled>Unlocking…</Button>}
              {c.isError && <p role="alert" className="mt-3 text-destructive">Payment could not be confirmed yet.</p>}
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

import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/checkout/return")({
  validateSearch: (search: Record<string, unknown>): { session_id?: string } =>
    typeof search["session_id"] === "string" ? { session_id: search["session_id"] } : {},
  head: () => ({ meta: [{ title: "Payment received — QuestionsCamp" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutReturn,
});

function CheckoutReturn() {
  const { session_id } = Route.useSearch();
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      {session_id ? (
        <>
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden />
          <h1 className="mt-4 text-3xl font-semibold">Thank you — payment received</h1>
          <p className="mt-3 text-muted-foreground">We've emailed your receipt. Your teacher will confirm the enrolment, and you can follow it on your dashboard.</p>
        </>
      ) : (
        <h1 className="text-3xl font-semibold">No payment information found</h1>
      )}
      <Button asChild className="mt-6"><Link to="/dashboard">Go to dashboard</Link></Button>
    </div>
  );
}

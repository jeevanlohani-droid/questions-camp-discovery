import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useCallback } from "react";
import { getStripe } from "@/lib/stripe";

/** Mount once per checkout; fetchSecret must return the session client secret or throw. */
export function EmbeddedCheckoutPanel({ fetchSecret }: { fetchSecret: () => Promise<string> }) {
  const fetchClientSecret = useCallback(fetchSecret, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div id="checkout" className="min-h-[400px]">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}

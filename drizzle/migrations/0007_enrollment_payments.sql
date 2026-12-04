CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  booking_request_id uuid REFERENCES public.booking_requests(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('course','compass')),
  price_id text NOT NULL,
  months int,
  stripe_session_id text NOT NULL UNIQUE,
  stripe_subscription_id text UNIQUE,
  stripe_customer_id text,
  status text NOT NULL DEFAULT 'pending',
  environment text NOT NULL CHECK (environment IN ('sandbox','live')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_user_idx ON public.payments(user_id, created_at DESC);
CREATE INDEX payments_booking_idx ON public.payments(booking_request_id);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Payers, providers and admins read payments" ON public.payments FOR SELECT TO authenticated
USING (user_id = (select auth.uid())
  OR booking_request_id IN (SELECT id FROM public.booking_requests WHERE provider_id = (select auth.uid()))
  OR (select public.has_role((select auth.uid()), 'admin')));
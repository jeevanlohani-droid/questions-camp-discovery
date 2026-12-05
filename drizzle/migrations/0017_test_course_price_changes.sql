ALTER TABLE public.program_pricing ADD COLUMN sandbox_monthly_cents integer CHECK (sandbox_monthly_cents > 0), ADD COLUMN sandbox_stripe_price_id text;
CREATE TABLE public.course_price_changes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), level_number integer NOT NULL CHECK (level_number BETWEEN 1 AND 5), modality text NOT NULL CHECK (modality IN ('online','in_person')), monthly_cents integer NOT NULL CHECK (monthly_cents > 0), stripe_price_id text, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done')), created_by uuid NOT NULL REFERENCES public.profiles(id), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.course_price_changes TO authenticated;
GRANT ALL ON public.course_price_changes TO service_role;
ALTER TABLE public.course_price_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators read test price changes" ON public.course_price_changes FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE UNIQUE INDEX course_price_change_pending ON public.course_price_changes(level_number,modality) WHERE status='pending';
CREATE OR REPLACE FUNCTION public.admin_begin_test_price_change(_level_number integer,_modality text,_monthly_cents integer) RETURNS public.course_price_changes LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE change public.course_price_changes;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 IF _monthly_cents IS NULL OR _monthly_cents<=0 THEN RAISE EXCEPTION 'Monthly price must be greater than zero'; END IF;
 PERFORM 1 FROM public.program_pricing WHERE level_number=_level_number AND modality=_modality FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Program pricing tier not found'; END IF;
 SELECT * INTO change FROM public.course_price_changes WHERE level_number=_level_number AND modality=_modality AND status='pending';
 IF FOUND THEN
  IF change.monthly_cents <> _monthly_cents THEN RAISE EXCEPTION 'Finish the pending test price change before choosing another amount'; END IF;
  RETURN change;
 END IF;
 INSERT INTO public.course_price_changes(level_number,modality,monthly_cents,created_by) VALUES(_level_number,_modality,_monthly_cents,auth.uid()) RETURNING * INTO change;
 RETURN change;
END $$;
REVOKE ALL ON FUNCTION public.admin_begin_test_price_change(integer,text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_begin_test_price_change(integer,text,integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.finish_test_price_change(_change_id uuid,_price_id text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE change public.course_price_changes;
BEGIN
 SELECT * INTO change FROM public.course_price_changes WHERE id=_change_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Price change not found'; END IF;
 IF _price_id IS NULL OR _price_id NOT LIKE 'price_%' THEN RAISE EXCEPTION 'Invalid Stripe price'; END IF;
 UPDATE public.program_pricing SET sandbox_monthly_cents=change.monthly_cents,sandbox_stripe_price_id=_price_id WHERE level_number=change.level_number AND modality=change.modality;
 UPDATE public.course_price_changes SET stripe_price_id=_price_id,status='done' WHERE id=_change_id;
END $$;
REVOKE ALL ON FUNCTION public.finish_test_price_change(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_test_price_change(uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.protect_course_price_lock() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF OLD.kind='course' AND OLD.locked_monthly_cents IS NOT NULL AND NEW.locked_monthly_cents IS DISTINCT FROM OLD.locked_monthly_cents THEN RAISE EXCEPTION 'Enrolled course price is locked for its whole run'; END IF;
 IF OLD.kind='course' AND OLD.locked_stripe_price_id IS NOT NULL AND NEW.locked_stripe_price_id IS DISTINCT FROM OLD.locked_stripe_price_id THEN RAISE EXCEPTION 'Enrolled course Stripe price is locked for its whole run'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_course_price_lock BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.protect_course_price_lock();
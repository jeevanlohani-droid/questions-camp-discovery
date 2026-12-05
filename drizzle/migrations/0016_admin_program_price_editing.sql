CREATE OR REPLACE FUNCTION public.admin_set_program_price(_level_number integer, _modality text, _monthly_cents integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;
  IF _monthly_cents IS NULL OR _monthly_cents <= 0 THEN
    RAISE EXCEPTION 'Monthly price must be greater than zero';
  END IF;
  UPDATE public.program_pricing SET monthly_cents = _monthly_cents
  WHERE level_number = _level_number AND modality = _modality;
  IF NOT FOUND THEN RAISE EXCEPTION 'Program pricing tier not found'; END IF;
  UPDATE public.listings l SET price_cents = _monthly_cents
  FROM public.courses c
  WHERE l.course_id = c.id AND c.level_number = _level_number AND l.format = _modality;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_program_price(integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_program_price(integer, text, integer) TO authenticated, service_role;
COMMENT ON FUNCTION public.admin_set_program_price(integer, text, integer) IS 'Admin-only monthly tier price update with atomic listing refresh. Does not mutate Stripe prices or subscriptions.';
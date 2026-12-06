CREATE OR REPLACE FUNCTION public.require_parent_agreement() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
  -- Family-submitted requests must carry a signed agreement; server-side next-course progression (runs as the owner) is exempt.
  IF current_user = 'authenticated' AND (NEW.student_record_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.parent_agreements a WHERE a.student_record_id=NEW.student_record_id AND a.parent_id=auth.uid())) THEN
    RAISE EXCEPTION 'Review and sign the Parental Agreement for this child before enrolling';
  END IF;
  RETURN NEW;
END $$;
GRANT EXECUTE ON FUNCTION public.require_parent_agreement() TO authenticated;
CREATE TABLE public.parent_agreements(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES public.profiles(id),
  student_record_id uuid NOT NULL REFERENCES public.student_records(id),
  version text NOT NULL,
  agreement_text text NOT NULL,
  consents jsonb NOT NULL,
  signed_name text NOT NULL,
  signed_at timestamptz NOT NULL DEFAULT now(),
  draft_only boolean NOT NULL DEFAULT true,
  UNIQUE(student_record_id, version)
);
GRANT SELECT ON public.parent_agreements TO authenticated;
GRANT ALL ON public.parent_agreements TO service_role;
ALTER TABLE public.parent_agreements ENABLE ROW LEVEL SECURITY;
CREATE INDEX parent_agreements_parent_idx ON public.parent_agreements(parent_id);
CREATE POLICY parent_agreement_read ON public.parent_agreements FOR SELECT TO authenticated
  USING (parent_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

CREATE OR REPLACE FUNCTION public.sign_parent_agreement(_student uuid, _version text, _text text, _name text, _consents jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE aid uuid; p text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.student_records WHERE id=_student AND parent_id=auth.uid()) THEN RAISE EXCEPTION 'Choose one of your own children'; END IF;
  IF length(trim(coalesce(_name,''))) < 2 OR length(coalesce(_text,'')) < 50 OR length(trim(coalesce(_version,''))) < 1 THEN RAISE EXCEPTION 'Type your full name to sign the agreement'; END IF;
  IF coalesce((_consents->>'learning_data')::boolean,false) IS NOT TRUE THEN RAISE EXCEPTION 'Learning data consent is required to enrol'; END IF;
  INSERT INTO public.parent_agreements(parent_id,student_record_id,version,agreement_text,consents,signed_name)
  VALUES (auth.uid(),_student,trim(_version),_text,_consents,trim(_name))
  ON CONFLICT (student_record_id,version) DO UPDATE SET consents=EXCLUDED.consents, signed_name=EXCLUDED.signed_name, signed_at=now(), agreement_text=EXCLUDED.agreement_text
  RETURNING id INTO aid;
  FOREACH p IN ARRAY ARRAY['learning_data','ai_personalization','communications','compass','media'] LOOP
    INSERT INTO public.child_consents(student_record_id,purpose,parent_id,granted,wording_version)
    VALUES (_student,p,auth.uid(),coalesce((_consents->>p)::boolean,false),trim(_version))
    ON CONFLICT (student_record_id,purpose) DO UPDATE SET granted=EXCLUDED.granted, wording_version=EXCLUDED.wording_version;
  END LOOP;
  PERFORM public.record_child_access(_student,'parent_agreement_signed');
  RETURN aid;
END $$;
REVOKE ALL ON FUNCTION public.sign_parent_agreement(uuid,text,text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sign_parent_agreement(uuid,text,text,text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.require_parent_agreement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.student_record_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.parent_agreements a WHERE a.student_record_id=NEW.student_record_id) THEN
    RAISE EXCEPTION 'Review and sign the Parental Agreement for this child before enrolling';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_parent_agreement() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER booking_requires_parent_agreement BEFORE INSERT ON public.booking_requests FOR EACH ROW EXECUTE FUNCTION public.require_parent_agreement();
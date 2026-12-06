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
  INSERT INTO public.child_data_access_log(student_record_id,actor_id,action) VALUES(_student,auth.uid(),'consent_change');
  RETURN aid;
END $$;
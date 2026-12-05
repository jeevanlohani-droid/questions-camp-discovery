ALTER TABLE public.compass_results ADD COLUMN respondent text NOT NULL DEFAULT 'student' CHECK (respondent IN ('student','parent'));
ALTER TABLE public.compass_results ADD COLUMN info jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX compass_results_student_resp_idx ON public.compass_results (student_record_id, respondent, created_at);

DROP FUNCTION IF EXISTS public.submit_compass(uuid, jsonb);
CREATE OR REPLACE FUNCTION public.submit_compass(_student_id uuid, _answers jsonb, _respondent text DEFAULT 'student', _info jsonb DEFAULT '{}'::jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); ent text; r jsonb; new_id uuid; credits int; used int; clean jsonb := '{}'::jsonb; k text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF _respondent NOT IN ('student','parent') THEN RAISE EXCEPTION 'Invalid respondent'; END IF;
  IF _respondent = 'parent' THEN
    IF NOT EXISTS (SELECT 1 FROM student_records WHERE id = _student_id AND parent_id = me) THEN RAISE EXCEPTION 'Only the child''s parent can complete the parent version'; END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM student_records WHERE id = _student_id AND (parent_id = me OR user_id = me)) THEN RAISE EXCEPTION 'Not your child'; END IF;
  IF jsonb_typeof(_info) = 'object' THEN
    FOREACH k IN ARRAY ARRAY['grade','age','school','gender'] LOOP
      IF jsonb_typeof(_info -> k) = 'string' AND length(btrim(_info ->> k)) BETWEEN 1 AND 80 THEN clean := clean || jsonb_build_object(k, btrim(_info ->> k)); END IF;
    END LOOP;
  END IF;
  IF EXISTS (SELECT 1 FROM enrollments WHERE student_record_id = _student_id) THEN ent := 'enrolled';
  ELSE
    SELECT count(*) INTO credits FROM payments WHERE kind = 'compass' AND status = 'paid' AND user_id IN (SELECT me UNION SELECT parent_id FROM student_records WHERE id = _student_id AND parent_id IS NOT NULL);
    SELECT count(*) INTO used FROM compass_results c JOIN student_records s ON s.id = c.student_record_id
      WHERE c.entitlement = 'standalone' AND c.respondent = _respondent AND (s.parent_id = (SELECT parent_id FROM student_records WHERE id = _student_id) OR s.id = _student_id);
    IF credits <= used THEN RAISE EXCEPTION 'A Curiosity Compass purchase or course enrolment is needed'; END IF;
    ent := 'standalone';
  END IF;
  r := public.compass_compute(_answers);
  INSERT INTO compass_results (student_record_id, taken_by, entitlement, respondent, info, answers, scores, overall, overall_score, percentile, band)
  VALUES (_student_id, me, ent, _respondent, clean, _answers, r->'scores', round((r->>'overall')::numeric), (r->>'overall')::numeric, NULL, r->>'band') RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb, text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb, text, jsonb) TO authenticated;
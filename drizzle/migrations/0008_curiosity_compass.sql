CREATE TABLE public.compass_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_record_id uuid NOT NULL REFERENCES public.student_records(id) ON DELETE CASCADE,
  taken_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  entitlement text NOT NULL CHECK (entitlement IN ('enrolled','standalone')),
  answers jsonb NOT NULL,
  scores jsonb NOT NULL,
  overall integer NOT NULL,
  percentile integer NOT NULL,
  band text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX compass_results_student_idx ON public.compass_results (student_record_id, created_at DESC);
CREATE INDEX compass_results_taken_by_idx ON public.compass_results (taken_by);
GRANT SELECT ON public.compass_results TO authenticated;
GRANT ALL ON public.compass_results TO service_role;
ALTER TABLE public.compass_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read authorized compass results" ON public.compass_results FOR SELECT TO authenticated USING (public.can_read_student(student_record_id));

CREATE OR REPLACE FUNCTION public.compass_compute(_answers jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE dims text[] := ARRAY['exploration','persistence','challenge','experiential','tools','questions','reflection'];
 d text; arr jsonb; v jsonb; s numeric; n int; scores jsonb := '{}'::jsonb; total numeric := 0; ov int; pc int; band text;
BEGIN
  IF jsonb_typeof(_answers) <> 'object' THEN RAISE EXCEPTION 'Invalid answers'; END IF;
  FOREACH d IN ARRAY dims LOOP
    arr := _answers -> d;
    IF arr IS NULL OR jsonb_typeof(arr) <> 'array' OR jsonb_array_length(arr) < 1 OR jsonb_array_length(arr) > 10 THEN RAISE EXCEPTION 'Missing answers for %', d; END IF;
    s := 0; n := 0;
    FOR v IN SELECT * FROM jsonb_array_elements(arr) LOOP
      IF jsonb_typeof(v) <> 'number' OR (v::text)::numeric NOT IN (1,2,3,4,5) THEN RAISE EXCEPTION 'Answers must be 1-5'; END IF;
      s := s + (v::text)::numeric; n := n + 1;
    END LOOP;
    scores := scores || jsonb_build_object(d, round(((s / n) - 1) / 4 * 100));
    total := total + round(((s / n) - 1) / 4 * 100);
  END LOOP;
  ov := round(total / 7);
  pc := least(99, greatest(1, round((ov - 20) * 1.25)::int));
  band := CASE WHEN pc < 25 THEN 'Emerging' WHEN pc < 50 THEN 'Developing' WHEN pc < 85 THEN 'Strong' ELSE 'Exceptional' END;
  RETURN jsonb_build_object('scores', scores, 'overall', ov, 'percentile', pc, 'band', band);
END $$;
REVOKE EXECUTE ON FUNCTION public.compass_compute(jsonb) FROM public, anon;

CREATE OR REPLACE FUNCTION public.submit_compass(_student_id uuid, _answers jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); ent text; r jsonb; new_id uuid; credits int; used int;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM student_records WHERE id = _student_id AND (parent_id = me OR user_id = me)) THEN RAISE EXCEPTION 'Not your child'; END IF;
  IF EXISTS (SELECT 1 FROM enrollments WHERE student_record_id = _student_id) THEN ent := 'enrolled';
  ELSE
    SELECT count(*) INTO credits FROM payments WHERE kind = 'compass' AND status = 'paid' AND user_id IN (SELECT me UNION SELECT parent_id FROM student_records WHERE id = _student_id AND parent_id IS NOT NULL);
    SELECT count(*) INTO used FROM compass_results c JOIN student_records s ON s.id = c.student_record_id WHERE c.entitlement = 'standalone' AND (s.parent_id = (SELECT parent_id FROM student_records WHERE id = _student_id) OR s.id = _student_id);
    IF credits <= used THEN RAISE EXCEPTION 'A Curiosity Compass purchase or course enrolment is needed'; END IF;
    ent := 'standalone';
  END IF;
  r := public.compass_compute(_answers);
  INSERT INTO compass_results (student_record_id, taken_by, entitlement, answers, scores, overall, percentile, band)
  VALUES (_student_id, me, ent, _answers, r->'scores', (r->>'overall')::int, (r->>'percentile')::int, r->>'band') RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb) TO authenticated;
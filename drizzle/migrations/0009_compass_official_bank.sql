ALTER TABLE public.compass_results ADD COLUMN overall_score numeric(3,2);
ALTER TABLE public.compass_results ALTER COLUMN percentile DROP NOT NULL;
COMMENT ON COLUMN public.compass_results.percentile IS 'DEPRECATED: provisional percentile removed; use overall_score + band';
COMMENT ON COLUMN public.compass_results.overall IS 'DEPRECATED: old 0-100 overall; use overall_score';

CREATE OR REPLACE FUNCTION public.compass_compute(_answers jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE dims text[] := ARRAY['exploration','persistence','challenge','questions','perspective','experiential','tools'];
 counts int[] := ARRAY[3,4,4,4,4,4,4];
 i int; d text; arr jsonb; v jsonb; s numeric; n int; scores jsonb := '{}'::jsonb; total numeric := 0; cnt int := 0; ov numeric; band text;
BEGIN
  IF jsonb_typeof(_answers) <> 'object' THEN RAISE EXCEPTION 'Invalid answers'; END IF;
  FOR i IN 1..7 LOOP
    d := dims[i]; arr := _answers -> d;
    IF arr IS NULL OR jsonb_typeof(arr) <> 'array' OR jsonb_array_length(arr) <> counts[i] THEN RAISE EXCEPTION 'Missing answers for %', d; END IF;
    s := 0; n := 0;
    FOR v IN SELECT * FROM jsonb_array_elements(arr) LOOP
      IF jsonb_typeof(v) <> 'number' OR (v::text)::numeric NOT IN (1,2,3,4) THEN RAISE EXCEPTION 'Answers must be 1-4'; END IF;
      s := s + (v::text)::numeric; n := n + 1;
    END LOOP;
    scores := scores || jsonb_build_object(d, round(s / n, 2));
    total := total + s; cnt := cnt + n;
  END LOOP;
  ov := round(total / cnt, 2);
  band := CASE WHEN ov < 2 THEN 'Emerging' WHEN ov < 2.75 THEN 'Developing' WHEN ov < 3.5 THEN 'Strong' ELSE 'Flourishing' END;
  RETURN jsonb_build_object('scores', scores, 'overall', ov, 'band', band);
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
  INSERT INTO compass_results (student_record_id, taken_by, entitlement, answers, scores, overall, overall_score, percentile, band)
  VALUES (_student_id, me, ent, _answers, r->'scores', round((r->>'overall')::numeric), (r->>'overall')::numeric, NULL, r->>'band') RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_compass(uuid, jsonb) TO authenticated;

-- Convert existing results (old 1-5, reflection) to the new 1-4 instrument.
WITH conv AS (
  SELECT c.id, (
    SELECT jsonb_object_agg(nk, (SELECT jsonb_agg(least(4, greatest(1, round(1 + ((e::text)::numeric - 1) * 0.75)))::int) FROM (SELECT e FROM jsonb_array_elements(c.answers -> ok) WITH ORDINALITY t(e, o) WHERE o <= cnt) x))
    FROM (VALUES ('exploration','exploration',3),('persistence','persistence',4),('challenge','challenge',4),('questions','questions',4),('perspective','reflection',4),('experiential','experiential',4),('tools','tools',4)) m(nk, ok, cnt)
  ) AS a
  FROM public.compass_results c WHERE c.overall_score IS NULL
), calc AS (SELECT id, a, public.compass_compute(a) r FROM conv)
UPDATE public.compass_results c SET answers = calc.a, scores = calc.r->'scores', overall_score = (calc.r->>'overall')::numeric,
  overall = round((calc.r->>'overall')::numeric), percentile = NULL, band = calc.r->>'band'
FROM calc WHERE c.id = calc.id;
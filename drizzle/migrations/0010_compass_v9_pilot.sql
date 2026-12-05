CREATE OR REPLACE FUNCTION public.compass_band(_s numeric) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN round(_s, 1) < 2.0 THEN 'Emerging' WHEN round(_s, 1) < 3.0 THEN 'Developing' WHEN round(_s, 1) < 3.6 THEN 'Strong' ELSE 'Very Strong' END $$;

CREATE OR REPLACE FUNCTION public.compass_compute(_answers jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE dims text[] := ARRAY['exploration','persistence','challenge','questions','perspective','experiential','tools'];
 d text; arr jsonb; v jsonb; s numeric; n int; scores jsonb := '{}'::jsonb; total numeric := 0; cnt int := 0; ov numeric;
BEGIN
  IF jsonb_typeof(_answers) <> 'object' THEN RAISE EXCEPTION 'Invalid answers'; END IF;
  FOREACH d IN ARRAY dims LOOP
    arr := _answers -> d;
    IF arr IS NULL OR jsonb_typeof(arr) <> 'array' OR jsonb_array_length(arr) <> 4 THEN RAISE EXCEPTION 'Missing answers for %', d; END IF;
    s := 0; n := 0;
    FOR v IN SELECT * FROM jsonb_array_elements(arr) LOOP
      IF jsonb_typeof(v) <> 'number' OR (v::text)::numeric NOT IN (1,2,3,4) THEN RAISE EXCEPTION 'Answers must be 1-4'; END IF;
      s := s + (v::text)::numeric; n := n + 1;
    END LOOP;
    scores := scores || jsonb_build_object(d, round(s / n, 2));
    total := total + s; cnt := cnt + n;
  END LOOP;
  ov := round(total / cnt, 2);
  RETURN jsonb_build_object('scores', scores, 'overall', ov, 'band', public.compass_band(ov));
END $$;
REVOKE EXECUTE ON FUNCTION public.compass_compute(jsonb) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.compass_band(numeric) FROM public, anon;

WITH conv AS (
  SELECT id, jsonb_set(answers, '{exploration}',
    jsonb_build_array(round((SELECT avg((e::text)::numeric) FROM jsonb_array_elements(answers->'exploration') e))::int) || (answers->'exploration')) a
  FROM public.compass_results WHERE jsonb_array_length(answers->'exploration') = 3
), calc AS (SELECT id, a, public.compass_compute(a) r FROM conv)
UPDATE public.compass_results c SET answers = calc.a, scores = calc.r->'scores', overall_score = (calc.r->>'overall')::numeric,
  overall = round((calc.r->>'overall')::numeric), band = calc.r->>'band'
FROM calc WHERE c.id = calc.id;
CREATE OR REPLACE FUNCTION public.compass_report_norms(_result_ids uuid[]) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE output jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF coalesce(array_length(_result_ids,1),0)>100 THEN RAISE EXCEPTION 'Request at most 100 report norms'; END IF;
 WITH latest AS (
 SELECT DISTINCT ON (r.respondent,CASE WHEN r.respondent='parent' THEN r.taken_by ELSE r.student_record_id END) r.* FROM public.compass_results r JOIN auth.users u ON u.id=r.taken_by
 WHERE r.overall_score IS NOT NULL AND r.taken_by IS NOT NULL AND u.email NOT LIKE 'demo.%@questionscamp.app' AND u.email NOT LIKE 'agent-test+%@example.com'
 ORDER BY r.respondent,CASE WHEN r.respondent='parent' THEN r.taken_by ELSE r.student_record_id END,r.created_at DESC,r.id DESC
 ), targets AS (SELECT r.* FROM public.compass_results r WHERE r.id=ANY(_result_ids) AND public.can_read_student(r.student_record_id)), metrics AS (
 SELECT t.id,t.respondent,k.key,CASE WHEN k.key='overall' THEN t.overall_score ELSE (t.scores->>k.key)::numeric END AS score FROM targets t CROSS JOIN (VALUES('overall'),('exploration'),('persistence'),('challenge'),('questions'),('perspective'),('experiential'),('tools')) k(key)
 ), ranks AS (
 SELECT m.id,m.key,count(l.id) AS n,CASE WHEN count(l.id)>=3 THEN round(100.0*(count(l.id) FILTER(WHERE (CASE WHEN m.key='overall' THEN l.overall_score ELSE (l.scores->>m.key)::numeric END)<m.score)+0.5*count(l.id) FILTER(WHERE (CASE WHEN m.key='overall' THEN l.overall_score ELSE (l.scores->>m.key)::numeric END)=m.score))/count(l.id)) ELSE NULL END AS percentile
 FROM metrics m LEFT JOIN latest l ON l.respondent=m.respondent GROUP BY m.id,m.key,m.score
 ), profiles AS (SELECT id,jsonb_build_object('count',max(n),'overall',max(percentile) FILTER(WHERE key='overall'),'dimensions',jsonb_object_agg(key,percentile) FILTER(WHERE key<>'overall')) AS norms FROM ranks GROUP BY id)
 SELECT coalesce(jsonb_object_agg(id,norms),'{}'::jsonb) INTO output FROM profiles;
 RETURN output;
END $$;
REVOKE ALL ON FUNCTION public.compass_report_norms(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.compass_report_norms(uuid[]) TO authenticated;
COMMENT ON FUNCTION public.compass_report_norms(uuid[]) IS 'Private empirical midrank percentiles from latest unique real respondents, separate student/parent cohorts, minimum n=3; excludes demo/test accounts. No raw cohort data returned.';
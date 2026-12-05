ALTER TABLE public.payments DROP CONSTRAINT payments_kind_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_kind_check CHECK (kind IN ('course','compass','compass_retake'));
ALTER TABLE public.payments ADD COLUMN student_record_id uuid REFERENCES public.student_records(id), ADD COLUMN respondent text CHECK (respondent IN ('student','parent'));
ALTER TABLE public.payments ADD CONSTRAINT retake_target_required CHECK (kind <> 'compass_retake' OR (student_record_id IS NOT NULL AND respondent IS NOT NULL));
ALTER TABLE public.compass_results ADD COLUMN payment_id uuid REFERENCES public.payments(id), ADD COLUMN is_paid_retake boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX compass_payment_respondent_once ON public.compass_results(payment_id,respondent) WHERE payment_id IS NOT NULL;
CREATE UNIQUE INDEX compass_retake_payment_once ON public.compass_results(payment_id) WHERE is_paid_retake;
CREATE INDEX compass_latest_by_version ON public.compass_results(student_record_id,respondent,created_at DESC);
CREATE OR REPLACE FUNCTION public.compass_next_date(_last timestamptz) RETURNS timestamptz LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT ((_last AT TIME ZONE 'UTC') + interval '3 months') AT TIME ZONE 'UTC' $$;
CREATE OR REPLACE FUNCTION public.compass_access(_student_id uuid,_respondent text DEFAULT 'student') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s student_records; last_date timestamptz; next_date timestamptz; enrolled boolean; pay uuid; legacy int; me uuid:=auth.uid();
BEGIN
 SELECT * INTO s FROM student_records WHERE id=_student_id;
 IF me IS NULL OR _respondent NOT IN ('student','parent') OR NOT (s.parent_id=me OR (_respondent='student' AND s.user_id=me)) THEN RETURN jsonb_build_object('allowed',false,'reason','view_only'); END IF;
 SELECT max(created_at) INTO last_date FROM compass_results WHERE student_record_id=s.id AND respondent=_respondent;
 SELECT EXISTS(SELECT 1 FROM enrollments WHERE student_record_id=s.id) INTO enrolled;
 IF enrolled THEN
  next_date:=public.compass_next_date(last_date);
  RETURN jsonb_build_object('allowed',last_date IS NULL OR now()>=next_date,'enrolled',true,'latest',last_date,'next_date',next_date,'reason',CASE WHEN last_date IS NOT NULL AND now()<next_date THEN 'quarterly' ELSE 'ready' END);
 END IF;
 IF last_date IS NOT NULL THEN
  SELECT p.id INTO pay FROM payments p WHERE p.kind='compass_retake' AND p.status='paid' AND p.student_record_id=s.id AND p.respondent=_respondent AND p.user_id IN (me,s.parent_id,s.user_id) AND NOT EXISTS(SELECT 1 FROM compass_results r WHERE r.payment_id=p.id) ORDER BY p.created_at LIMIT 1;
 ELSE
  SELECT count(*) INTO legacy FROM compass_results r JOIN student_records child ON child.id=r.student_record_id WHERE r.entitlement='standalone' AND r.payment_id IS NULL AND r.respondent=_respondent AND (child.parent_id=s.parent_id OR child.id=s.id);
  SELECT p.id INTO pay FROM payments p WHERE p.kind='compass' AND p.status='paid' AND p.user_id IN (me,s.parent_id,s.user_id) AND NOT EXISTS(SELECT 1 FROM compass_results r WHERE r.payment_id=p.id AND r.respondent=_respondent) ORDER BY p.created_at OFFSET legacy LIMIT 1;
 END IF;
 RETURN jsonb_build_object('allowed',pay IS NOT NULL,'enrolled',false,'latest',last_date,'payment_id',pay,'reason',CASE WHEN pay IS NOT NULL THEN 'ready' WHEN last_date IS NOT NULL THEN 'payment_required' ELSE 'purchase_required' END);
END $$;
REVOKE ALL ON FUNCTION public.compass_access(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.compass_access(uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.compass_access_list() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT coalesce(jsonb_agg(jsonb_build_object('student_id',s.id,'student',public.compass_access(s.id,'student'),'parent',public.compass_access(s.id,'parent'))),'[]'::jsonb) FROM student_records s WHERE s.parent_id=auth.uid() OR s.user_id=auth.uid() $$;
REVOKE ALL ON FUNCTION public.compass_access_list() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.compass_access_list() TO authenticated;
CREATE OR REPLACE FUNCTION public.submit_compass(_student_id uuid,_answers jsonb,_respondent text DEFAULT 'student',_info jsonb DEFAULT '{}') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE me uuid:=auth.uid(); s student_records; access jsonb; r jsonb; new_id uuid; clean jsonb:='{}'; k text; pay uuid; paid_retake boolean:=false;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT * INTO s FROM student_records WHERE id=_student_id FOR UPDATE;
 IF _respondent NOT IN ('student','parent') THEN RAISE EXCEPTION 'Invalid respondent'; END IF;
 IF _respondent='parent' AND s.parent_id IS DISTINCT FROM me THEN RAISE EXCEPTION 'Only the child''s parent can complete the parent version'; END IF;
 IF s.id IS NULL OR NOT (coalesce(s.parent_id=me,false) OR coalesce(s.user_id=me,false)) THEN RAISE EXCEPTION 'Not your child'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(coalesce(s.parent_id,s.user_id,me)::text,0));
 access:=public.compass_access(_student_id,_respondent);
 IF NOT coalesce((access->>'allowed')::boolean,false) THEN
  IF access->>'reason'='quarterly' THEN RAISE EXCEPTION 'Next retake available on %',access->>'next_date'; END IF;
  IF access->>'reason'='payment_required' THEN RAISE EXCEPTION 'Pay $15 for one Compass retake before continuing'; END IF;
  RAISE EXCEPTION 'A Curiosity Compass purchase or course enrolment is needed';
 END IF;
 pay:=(access->>'payment_id')::uuid;
 IF pay IS NOT NULL THEN SELECT kind='compass_retake' INTO paid_retake FROM payments WHERE id=pay FOR UPDATE; END IF;
 IF jsonb_typeof(_info)='object' THEN FOREACH k IN ARRAY ARRAY['grade','age','school','gender'] LOOP IF jsonb_typeof(_info->k)='string' AND length(btrim(_info->>k)) BETWEEN 1 AND 80 THEN clean:=clean||jsonb_build_object(k,btrim(_info->>k)); END IF; END LOOP; END IF;
 r:=public.compass_compute(_answers);
 INSERT INTO compass_results(student_record_id,taken_by,entitlement,respondent,info,answers,scores,overall,overall_score,percentile,band,payment_id,is_paid_retake)
 VALUES(_student_id,me,CASE WHEN (access->>'enrolled')::boolean THEN 'enrolled' ELSE 'standalone' END,_respondent,clean,_answers,r->'scores',round((r->>'overall')::numeric),(r->>'overall')::numeric,NULL,r->>'band',pay,coalesce(paid_retake,false)) RETURNING id INTO new_id;
 RETURN new_id;
END $$;
CREATE TABLE public.notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,student_record_id uuid NOT NULL REFERENCES public.student_records(id) ON DELETE CASCADE,result_id uuid NOT NULL REFERENCES public.compass_results(id) ON DELETE CASCADE,phase text NOT NULL CHECK (phase IN ('soon','now')),message text NOT NULL,read_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,result_id,phase));
GRANT SELECT,UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notification_recipient_select ON public.notifications FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY notification_recipient_update ON public.notifications FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
REVOKE UPDATE ON public.notifications FROM authenticated;
GRANT UPDATE(read_at) ON public.notifications TO authenticated;
CREATE INDEX notifications_recipient_recent ON public.notifications(user_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.compass_refresh_notifications() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE inserted int;
BEGIN
 WITH latest AS (SELECT DISTINCT ON (r.student_record_id,r.respondent) r.id,r.student_record_id,r.respondent,r.created_at FROM compass_results r WHERE EXISTS(SELECT 1 FROM enrollments e WHERE e.student_record_id=r.student_record_id) ORDER BY r.student_record_id,r.respondent,r.created_at DESC),due AS (SELECT l.*,s.name,s.parent_id,s.user_id,public.compass_next_date(l.created_at) AS opens FROM latest l JOIN student_records s ON s.id=l.student_record_id),targets AS (SELECT d.*,recipient,CASE WHEN now()>=opens THEN 'now' ELSE 'soon' END AS phase FROM due d CROSS JOIN LATERAL (SELECT d.parent_id AS recipient UNION SELECT d.user_id) u WHERE recipient IS NOT NULL AND now()>=opens-interval '14 days')
 INSERT INTO notifications(user_id,student_record_id,result_id,phase,message) SELECT recipient,student_record_id,id,phase,name||'''s Curiosity Compass is ready for a refresh '||CASE phase WHEN 'soon' THEN 'soon' ELSE 'now' END||' — see how their curiosity has grown. ('||CASE respondent WHEN 'parent' THEN 'Parent version' ELSE 'Student self-report' END||')' FROM targets ON CONFLICT(user_id,result_id,phase) DO NOTHING;
 GET DIAGNOSTICS inserted=ROW_COUNT; RETURN inserted;
END $$;
REVOKE ALL ON FUNCTION public.compass_refresh_notifications() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.compass_refresh_notifications() TO service_role;
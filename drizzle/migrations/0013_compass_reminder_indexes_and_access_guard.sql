DO $$ BEGIN EXECUTE replace(pg_get_functiondef('public.compass_access(uuid,text)'::regprocedure), 'NOT (s.parent_id=me OR (_respondent=''student'' AND s.user_id=me))', 'NOT (coalesce(s.parent_id=me,false) OR (_respondent=''student'' AND coalesce(s.user_id=me,false)))'); END $$;
CREATE INDEX notifications_result_idx ON public.notifications(result_id);
CREATE INDEX notifications_student_idx ON public.notifications(student_record_id);
CREATE INDEX payments_retake_target_idx ON public.payments(student_record_id,respondent,created_at) WHERE kind='compass_retake';
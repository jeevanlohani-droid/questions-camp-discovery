CREATE OR REPLACE FUNCTION public.classroom_events()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE session_student record;
BEGIN
 IF TG_TABLE_NAME='class_sessions' THEN
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
   INSERT INTO public.operational_audit(actor_id,action,target_id) VALUES(auth.uid(),'Session completed',NEW.id);
   FOR session_student IN SELECT st.id,st.name,st.parent_id,st.user_id,a.status FROM public.session_attendance a JOIN public.student_records st ON st.id=a.student_record_id WHERE a.session_id=NEW.id LOOP
    INSERT INTO public.learning_notifications(user_id,event_key,message)
    SELECT recipient,'session:'||NEW.id::text,CASE WHEN session_student.status='absent' THEN session_student.name||' missed a session. A catch-up is ready — open the weekly learning page.' ELSE session_student.name||'''s session is complete. Attendance and reviewed learning are ready.' END
    FROM unnest(ARRAY[session_student.parent_id,session_student.user_id]) recipient WHERE recipient IS NOT NULL ON CONFLICT(user_id,event_key) DO NOTHING;
   END LOOP;
  END IF;
 ELSE
  INSERT INTO public.operational_audit(actor_id,action,target_id) VALUES(auth.uid(),'Worksheet reviewed',NEW.worksheet_id);
  INSERT INTO public.learning_notifications(user_id,event_key,message)
  SELECT recipient,'review:'||NEW.worksheet_id::text||':'||NEW.worksheet_updated_at::text,'Teacher feedback is ready for '||review_student.name||'.'
  FROM public.student_records review_student CROSS JOIN LATERAL unnest(ARRAY[review_student.parent_id,review_student.user_id]) recipient
  WHERE review_student.id=NEW.student_record_id AND recipient IS NOT NULL ON CONFLICT(user_id,event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
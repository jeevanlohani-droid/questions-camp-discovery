CREATE OR REPLACE FUNCTION public.communications_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_TABLE_NAME='class_notices' THEN
  INSERT INTO public.learning_notifications(user_id,event_key,message)
  SELECT DISTINCT r.recipient,'notice:'||NEW.id::text,NEW.message
  FROM public.enrollments e JOIN public.student_records s ON s.id=e.student_record_id
  CROSS JOIN LATERAL (VALUES (s.user_id), (CASE WHEN public.has_child_consent(s.id,'communications') THEN s.parent_id END)) r(recipient)
  WHERE e.listing_id=NEW.listing_id AND r.recipient IS NOT NULL ON CONFLICT(user_id,event_key) DO NOTHING;
 ELSE
  INSERT INTO public.learning_notifications(user_id,event_key,message,destination)
  SELECT user_id,'support:'||NEW.id::text,'Questions Camp replied to your Help conversation.','support' FROM public.support_threads WHERE id=NEW.thread_id AND user_id<>NEW.sender_id ON CONFLICT(user_id,event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.classroom_events() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE session_student record;
BEGIN
 IF TG_TABLE_NAME='class_sessions' THEN
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
   INSERT INTO public.operational_audit(actor_id,action,target_id) VALUES(auth.uid(),'Session completed',NEW.id);
   FOR session_student IN SELECT st.id,st.name,st.parent_id,st.user_id,a.status FROM public.session_attendance a JOIN public.student_records st ON st.id=a.student_record_id WHERE a.session_id=NEW.id LOOP
    INSERT INTO public.learning_notifications(user_id,event_key,message)
    SELECT recipient,'session:'||NEW.id::text,CASE WHEN session_student.status='absent' THEN session_student.name||' missed a session. A catch-up is ready — open the weekly learning page.' ELSE session_student.name||'''s session is complete. Attendance and reviewed learning are ready.' END
    FROM unnest(ARRAY[CASE WHEN public.has_child_consent(session_student.id,'communications') THEN session_student.parent_id END, session_student.user_id]) recipient
    WHERE recipient IS NOT NULL ON CONFLICT(user_id,event_key) DO NOTHING;
   END LOOP;
  END IF;
 ELSE
  INSERT INTO public.operational_audit(actor_id,action,target_id) VALUES(auth.uid(),'Worksheet reviewed',NEW.worksheet_id);
  INSERT INTO public.learning_notifications(user_id,event_key,message)
  SELECT recipient,'review:'||NEW.worksheet_id::text||':'||NEW.worksheet_updated_at::text,'Teacher feedback is ready for '||review_student.name||'.'
  FROM public.student_records review_student
  CROSS JOIN LATERAL unnest(ARRAY[CASE WHEN public.has_child_consent(review_student.id,'communications') THEN review_student.parent_id END, review_student.user_id]) recipient
  WHERE review_student.id=NEW.student_record_id AND recipient IS NOT NULL ON CONFLICT(user_id,event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
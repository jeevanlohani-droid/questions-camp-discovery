CREATE INDEX course_price_changes_creator_idx ON public.course_price_changes(created_by);
ALTER TABLE public.payments ADD COLUMN locked_monthly_cents integer, ADD COLUMN locked_stripe_price_id text, ADD COLUMN auto_progression boolean NOT NULL DEFAULT false, ADD COLUMN course_end_at timestamptz, ADD COLUMN previous_payment_id uuid REFERENCES public.payments(id), ADD COLUMN progression_note text;
CREATE UNIQUE INDEX payments_previous_course_idx ON public.payments(previous_payment_id) WHERE previous_payment_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.stop_course_progression(_payment_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 UPDATE public.payments SET auto_progression=false,progression_note='Next-course auto-enrolment cancelled',updated_at=now() WHERE id=_payment_id AND user_id=auth.uid() AND kind='course' AND environment='sandbox';
 IF NOT FOUND THEN RAISE EXCEPTION 'Course payment not found'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.stop_course_progression(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.stop_course_progression(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.prepare_next_test_course(_payment_id uuid) RETURNS public.payments LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.payments; newp public.payments; req public.booking_requests; current_course public.courses; next_course public.courses; session public.listings; tier public.program_pricing; booking uuid; BEGIN
 SELECT * INTO p FROM public.payments WHERE id=_payment_id FOR UPDATE;
 IF NOT FOUND OR p.environment<>'sandbox' OR p.kind<>'course' THEN RAISE EXCEPTION 'Test course payment not found'; END IF;
 SELECT * INTO newp FROM public.payments WHERE previous_payment_id=p.id;
 IF FOUND THEN RETURN newp; END IF;
 IF NOT p.auto_progression OR p.status<>'completed' OR p.course_end_at IS NULL OR p.course_end_at>now() THEN RETURN NULL; END IF;
 SELECT * INTO req FROM public.booking_requests WHERE id=p.booking_request_id;
 IF req.status<>'accepted' THEN UPDATE public.payments SET progression_note='Next course paused: current enrolment is not confirmed',updated_at=now() WHERE id=p.id; RETURN NULL; END IF;
 SELECT c.* INTO current_course FROM public.courses c JOIN public.listings l ON l.course_id=c.id WHERE l.id=req.listing_id;
 SELECT * INTO next_course FROM public.courses WHERE (level_number,position)>(current_course.level_number,current_course.position) ORDER BY level_number,position LIMIT 1;
 IF NOT FOUND THEN UPDATE public.payments SET progression_note='Program ladder complete',auto_progression=false WHERE id=p.id; RETURN NULL; END IF;
 IF next_course.level_number>1 AND EXISTS(SELECT 1 FROM public.courses c WHERE c.level_number<next_course.level_number AND NOT EXISTS(SELECT 1 FROM public.student_course_completions sc WHERE sc.student_record_id=req.student_record_id AND sc.course_id=c.id)) THEN UPDATE public.payments SET progression_note='Next course paused: previous-level completions are needed' WHERE id=p.id; RETURN NULL; END IF;
 SELECT l.* INTO session FROM public.listings l JOIN public.listings prev ON prev.id=req.listing_id WHERE l.course_id=next_course.id AND l.provider_id=req.provider_id AND l.format=prev.format AND l.branch_id IS NOT DISTINCT FROM prev.branch_id AND l.status='published' AND (l.end_date IS NULL OR l.end_date>=current_date) AND (l.start_date IS NULL OR l.start_date<=current_date) ORDER BY l.created_at,l.id LIMIT 1;
 IF NOT FOUND THEN UPDATE public.payments SET progression_note='Next course paused: no available next-course session with the same provider and modality' WHERE id=p.id; RETURN NULL; END IF;
 PERFORM 1 FROM public.listings WHERE id=session.id FOR UPDATE;
 IF session.capacity IS NOT NULL AND (SELECT count(*) FROM public.enrollments WHERE listing_id=session.id)>=session.capacity THEN UPDATE public.payments SET progression_note='Next course paused: session is full' WHERE id=p.id; RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.enrollments WHERE listing_id=session.id AND student_record_id=req.student_record_id) THEN UPDATE public.payments SET progression_note='Next course paused: child is already enrolled' WHERE id=p.id; RETURN NULL; END IF;
 SELECT * INTO tier FROM public.program_pricing WHERE level_number=next_course.level_number AND modality=session.format FOR SHARE;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM public.course_price_changes WHERE level_number=next_course.level_number AND modality=session.format AND status='pending') THEN UPDATE public.payments SET progression_note='Next course paused: current price is unavailable' WHERE id=p.id; RETURN NULL; END IF;
 INSERT INTO public.booking_requests(listing_id,family_id,provider_id,student_record_id,child_name,child_age,contact_email,message) VALUES(session.id,req.family_id,session.provider_id,req.student_record_id,req.child_name,req.child_age,req.contact_email,'Automatic next-course enrolment authorized at checkout') RETURNING id INTO booking;
 INSERT INTO public.payments(user_id,booking_request_id,student_record_id,kind,price_id,months,stripe_session_id,stripe_customer_id,environment,status,locked_monthly_cents,locked_stripe_price_id,auto_progression,previous_payment_id) VALUES(p.user_id,booking,req.student_record_id,'course','course_l'||tier.level_number||'_'||tier.modality||'_monthly',tier.months,'auto_'||p.id,p.stripe_customer_id,'sandbox','processing',coalesce(tier.sandbox_monthly_cents,tier.monthly_cents),tier.sandbox_stripe_price_id,true,p.id) RETURNING * INTO newp;
 UPDATE public.payments SET progression_note='Next-course enrolment processing' WHERE id=p.id;
 RETURN newp;
END $$;
REVOKE ALL ON FUNCTION public.prepare_next_test_course(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_next_test_course(uuid) TO service_role;
CREATE TABLE public.teacher_onboarding (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 phone text NOT NULL DEFAULT '', date_of_birth date, qualification text NOT NULL DEFAULT '', experience text NOT NULL DEFAULT '', availability text NOT NULL DEFAULT '', languages text NOT NULL DEFAULT '', emergency_contact text NOT NULL DEFAULT '', payment_details text NOT NULL DEFAULT '', id_document text, qualification_document text, submitted_at timestamptz, certification_requested_at timestamptz, review_status text NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','approved','changes_requested')), review_note text NOT NULL DEFAULT '', reviewed_at timestamptz,
 CHECK(submitted_at IS NULL OR qualification IN ('Bachelor''s degree','Postgraduate diploma','Master''s degree','Doctorate (PhD/EdD)')),
 CHECK(id_document IS NULL OR id_document LIKE user_id::text || '/id/%'),
 CHECK(qualification_document IS NULL OR qualification_document LIKE user_id::text || '/qualification/%')
);
GRANT SELECT,INSERT,UPDATE ON public.teacher_onboarding TO authenticated;
GRANT ALL ON public.teacher_onboarding TO service_role;
ALTER TABLE public.teacher_onboarding ENABLE ROW LEVEL SECURITY;
CREATE POLICY teacher_onboarding_read ON public.teacher_onboarding FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY teacher_onboarding_insert ON public.teacher_onboarding FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()) AND (select public.has_role((select auth.uid()),'teacher')));
CREATE POLICY teacher_onboarding_update ON public.teacher_onboarding FOR UPDATE TO authenticated USING ((user_id=(select auth.uid()) AND (select public.has_role((select auth.uid()),'teacher'))) OR (select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((user_id=(select auth.uid()) AND (select public.has_role((select auth.uid()),'teacher'))) OR (select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.teacher_training_modules (id text PRIMARY KEY, stage integer NOT NULL CHECK(stage BETWEEN 1 AND 3), position integer NOT NULL, title text NOT NULL, answer_key integer[] NOT NULL);
GRANT SELECT(id,stage,position,title) ON public.teacher_training_modules TO authenticated;
GRANT ALL ON public.teacher_training_modules TO service_role;
ALTER TABLE public.teacher_training_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY training_module_read ON public.teacher_training_modules FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'teacher')) OR (select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.teacher_training_modules VALUES
('p1a',1,1,'Welcome to Questions Camp',ARRAY[1,1]),('p1b',1,2,'Critical Thinking Driven Learning (CTDL)',ARRAY[1,2,1]),('p1c',1,3,'The Mindset of Questions Camp',ARRAY[1]),('p1d',1,4,'The Curiosity Compass',ARRAY[1]),('p2a',2,1,'Three Principles of CTDL',ARRAY[2]),('p2b',2,2,'Questions Camp Facilitator Moves',ARRAY[1,1,0]),('p2c',2,3,'The Facilitator Guide',ARRAY[1]),('m1',3,1,'Module 1 · Your Virtual Classroom',ARRAY[0,1,2,1]),('m2',3,2,'Module 2 · Phase 1 — Days 1–6 (Prototype & Community)',ARRAY[1,1,1,1]),('m3',3,3,'Module 3 · Phase 2 — Days 7–16 (Voice & Choice)',ARRAY[1,1,2,1]),('m4',3,4,'Module 4 · Virtual-Specific Facilitation',ARRAY[1,1,2,1]),('m5',3,5,'Module 5 · Assessment & Progress Tracking',ARRAY[1,2,2,1]),('m6',3,6,'Module 6 · Before You Start — Go/No-Go',ARRAY[0,1,1]);
CREATE TABLE public.teacher_training_progress (user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,module_id text NOT NULL REFERENCES public.teacher_training_modules(id),read_at timestamptz,answers integer[],reflection text NOT NULL DEFAULT '',score integer NOT NULL DEFAULT 0 CHECK(score BETWEEN 0 AND 100),passed_at timestamptz,attempts integer NOT NULL DEFAULT 0,PRIMARY KEY(user_id,module_id));
GRANT SELECT ON public.teacher_training_progress TO authenticated;
GRANT ALL ON public.teacher_training_progress TO service_role;
ALTER TABLE public.teacher_training_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY teacher_training_progress_read ON public.teacher_training_progress FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.teacher_training_action(p_module text,p_answers integer[] DEFAULT NULL,p_reflection text DEFAULT '') RETURNS public.teacher_training_progress LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); m public.teacher_training_modules; result public.teacher_training_progress; correct integer; pct integer;
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid,'teacher') THEN RAISE EXCEPTION 'Approved teacher access required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,71));
 IF NOT EXISTS(SELECT 1 FROM public.teacher_onboarding WHERE user_id=uid AND submitted_at IS NOT NULL) THEN RAISE EXCEPTION 'Complete your teacher profile first'; END IF;
 SELECT * INTO m FROM public.teacher_training_modules WHERE id=p_module;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown training module'; END IF;
 IF EXISTS(SELECT 1 FROM public.teacher_training_modules t WHERE t.stage<m.stage AND NOT EXISTS(SELECT 1 FROM public.teacher_training_progress p WHERE p.user_id=uid AND p.module_id=t.id AND p.passed_at IS NOT NULL)) THEN RAISE EXCEPTION 'Complete the previous training course first'; END IF;
 INSERT INTO public.teacher_training_progress(user_id,module_id,read_at) VALUES(uid,p_module,now()) ON CONFLICT(user_id,module_id) DO NOTHING;
 IF p_answers IS NOT NULL THEN
  IF cardinality(p_answers)<>cardinality(m.answer_key) OR EXISTS(SELECT 1 FROM unnest(p_answers) a WHERE a IS NULL OR a<0 OR a>3) THEN RAISE EXCEPTION 'Answer every quiz question'; END IF;
  IF length(p_reflection)>10000 THEN RAISE EXCEPTION 'Reflection is too long'; END IF;
  SELECT count(*) INTO correct FROM generate_subscripts(m.answer_key,1) i WHERE p_answers[i]=m.answer_key[i];
  pct:=round(100.0*correct/cardinality(m.answer_key));
  UPDATE public.teacher_training_progress SET answers=p_answers,reflection=p_reflection,score=pct,attempts=attempts+1,passed_at=CASE WHEN pct>=75 THEN coalesce(passed_at,now()) ELSE passed_at END WHERE user_id=uid AND module_id=p_module;
 END IF;
 SELECT * INTO result FROM public.teacher_training_progress WHERE user_id=uid AND module_id=p_module; RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.teacher_training_action(text,integer[],text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.teacher_training_action(text,integer[],text) TO authenticated,service_role;
CREATE FUNCTION public.request_teacher_certification() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid,'teacher') THEN RAISE EXCEPTION 'Approved teacher access required' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM public.teacher_training_modules m WHERE NOT EXISTS(SELECT 1 FROM public.teacher_training_progress p WHERE p.user_id=uid AND p.module_id=m.id AND p.passed_at IS NOT NULL)) THEN RAISE EXCEPTION 'Pass all 13 training modules first'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.teacher_onboarding WHERE user_id=uid AND submitted_at IS NOT NULL AND id_document IS NOT NULL AND qualification_document IS NOT NULL) THEN RAISE EXCEPTION 'Upload ID and qualification documents first'; END IF;
 UPDATE public.teacher_onboarding SET certification_requested_at=coalesce(certification_requested_at,now()) WHERE user_id=uid;
END $$;
REVOKE ALL ON FUNCTION public.request_teacher_certification() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_teacher_certification() TO authenticated,service_role;
CREATE FUNCTION public.guard_teacher_onboarding() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.user_id<>auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF NOT public.has_role(auth.uid(),'admin') THEN
  IF TG_OP='INSERT' AND (NEW.review_status<>'pending' OR NEW.review_note<>'' OR NEW.reviewed_at IS NOT NULL OR NEW.certification_requested_at IS NOT NULL) THEN RAISE EXCEPTION 'Review fields are administrator-only' USING ERRCODE='42501'; END IF;
  IF TG_OP='UPDATE' AND (NEW.review_status IS DISTINCT FROM OLD.review_status OR NEW.review_note IS DISTINCT FROM OLD.review_note OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at) THEN RAISE EXCEPTION 'Review fields are administrator-only' USING ERRCODE='42501'; END IF;
  IF TG_OP='UPDATE' AND NEW.certification_requested_at IS DISTINCT FROM OLD.certification_requested_at THEN
   IF EXISTS(SELECT 1 FROM public.teacher_training_modules m WHERE NOT EXISTS(SELECT 1 FROM public.teacher_training_progress p WHERE p.user_id=NEW.user_id AND p.module_id=m.id AND p.passed_at IS NOT NULL)) OR NEW.id_document IS NULL OR NEW.qualification_document IS NULL OR NEW.submitted_at IS NULL THEN RAISE EXCEPTION 'Complete training and upload documents first'; END IF;
  END IF;
 END IF;
 IF NEW.review_status='approved' THEN
  IF NEW.submitted_at IS NULL OR NEW.id_document IS NULL OR NEW.qualification_document IS NULL OR NEW.certification_requested_at IS NULL THEN RAISE EXCEPTION 'Onboarding and certification request must be complete'; END IF;
  IF EXISTS(SELECT 1 FROM public.teacher_training_modules m WHERE NOT EXISTS(SELECT 1 FROM public.teacher_training_progress p WHERE p.user_id=NEW.user_id AND p.module_id=m.id AND p.passed_at IS NOT NULL)) THEN RAISE EXCEPTION 'Training must be complete'; END IF;
 END IF;
 IF TG_OP='UPDATE' AND OLD.review_status='approved' AND (NEW.id_document IS DISTINCT FROM OLD.id_document OR NEW.qualification_document IS DISTINCT FROM OLD.qualification_document OR NEW.qualification IS DISTINCT FROM OLD.qualification) THEN NEW.review_status:='pending'; NEW.reviewed_at:=NULL; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER teacher_onboarding_guard BEFORE INSERT OR UPDATE ON public.teacher_onboarding FOR EACH ROW EXECUTE FUNCTION public.guard_teacher_onboarding();
CREATE POLICY teacher_document_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='teacher-onboarding' AND (storage.foldername(name))[1]=(select auth.uid())::text AND (select public.has_role((select auth.uid()),'teacher')));
CREATE POLICY teacher_document_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='teacher-onboarding' AND ((storage.foldername(name))[1]=(select auth.uid())::text OR (select public.has_role((select auth.uid()),'admin'))));
CREATE POLICY teacher_document_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='teacher-onboarding' AND (storage.foldername(name))[1]=(select auth.uid())::text AND (select public.has_role((select auth.uid()),'teacher')));

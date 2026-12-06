CREATE INDEX teacher_training_progress_module_idx ON public.teacher_training_progress(module_id);
CREATE FUNCTION public.check_teacher_document_paths() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.id_document IS NOT NULL AND NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='teacher-onboarding' AND name=NEW.id_document) THEN RAISE EXCEPTION 'Upload your ID document before attaching it'; END IF;
 IF NEW.qualification_document IS NOT NULL AND NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='teacher-onboarding' AND name=NEW.qualification_document) THEN RAISE EXCEPTION 'Upload your qualification document before attaching it'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER teacher_document_paths_guard BEFORE INSERT OR UPDATE ON public.teacher_onboarding FOR EACH ROW EXECUTE FUNCTION public.check_teacher_document_paths();
CREATE OR REPLACE FUNCTION public.teacher_training_action(p_module text,p_answers integer[] DEFAULT NULL,p_reflection text DEFAULT '') RETURNS public.teacher_training_progress LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); m public.teacher_training_modules; result public.teacher_training_progress; correct integer; pct integer;
BEGIN
 IF uid IS NULL OR NOT public.has_role(uid,'teacher') THEN RAISE EXCEPTION 'Approved teacher access required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(uid::text,71));
 IF NOT EXISTS(SELECT 1 FROM public.teacher_onboarding WHERE user_id=uid AND submitted_at IS NOT NULL) THEN RAISE EXCEPTION 'Complete your teacher profile first'; END IF;
 SELECT * INTO m FROM public.teacher_training_modules WHERE id=p_module;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown training module'; END IF;
 IF EXISTS(SELECT 1 FROM public.teacher_training_modules t WHERE t.stage<m.stage AND NOT EXISTS(SELECT 1 FROM public.teacher_training_progress p WHERE p.user_id=uid AND p.module_id=t.id AND p.passed_at IS NOT NULL)) THEN RAISE EXCEPTION 'Complete the previous training course first'; END IF;
 IF p_answers IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.teacher_training_progress WHERE user_id=uid AND module_id=p_module AND read_at IS NOT NULL) THEN RAISE EXCEPTION 'Read this module before submitting its quiz'; END IF;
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
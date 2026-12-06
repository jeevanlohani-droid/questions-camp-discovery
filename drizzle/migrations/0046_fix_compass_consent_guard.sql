CREATE OR REPLACE FUNCTION public.guard_learning_consent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_child_consent(NEW.student_record_id, CASE WHEN TG_TABLE_NAME='compass_results' THEN 'compass' ELSE 'learning_data' END) THEN
    RAISE EXCEPTION 'A parent must grant the separate consent for this activity first';
  END IF;
  IF TG_TABLE_NAME='student_worksheets' THEN
    IF NOT EXISTS(SELECT 1 FROM public.learning_lessons x JOIN public.listings l ON l.course_id=x.course_id
                  WHERE x.id=(to_jsonb(NEW)->>'lesson_id')::uuid AND public.active_course_enrollment(NEW.student_record_id,l.id)) THEN
      RAISE EXCEPTION 'An active unfinished course is required to save new work';
    END IF;
  END IF;
  RETURN NEW;
END $$;
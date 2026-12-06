DROP POLICY "Family, class teacher and admins read results" ON public.moodle_activity_results;
REVOKE ALL ON public.moodle_activity_results FROM authenticated;
COMMENT ON TABLE public.moodle_activity_results IS 'DEPRECATED: Questions Camp does not use Moodle';
DELETE FROM public.delivery_links WHERE external_ref NOT LIKE 'https://%' OR role='test';
COMMENT ON COLUMN public.delivery_links.delivery_system IS 'DEPRECATED: Moodle not used';
COMMENT ON COLUMN public.delivery_links.launch_mode IS 'DEPRECATED: Moodle not used';
ALTER TABLE public.delivery_links ALTER COLUMN launch_mode SET DEFAULT 'url';
ALTER TABLE public.delivery_links DROP CONSTRAINT IF EXISTS delivery_links_role_check;
ALTER TABLE public.delivery_links ADD CONSTRAINT delivery_links_role_check CHECK (role IN ('teacher_guide','course_plan','student_guide','live_class'));
ALTER TABLE public.delivery_links ADD CONSTRAINT delivery_links_https CHECK (external_ref ~ '^https://');
DROP POLICY "Read links for readable weeks" ON public.delivery_links;
CREATE POLICY "Read links for readable weeks" ON public.delivery_links FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()),'admin'))
  OR ((select public.has_role((select auth.uid()),'teacher')) AND EXISTS (SELECT 1 FROM public.learning_lessons l WHERE l.id=lesson_id))
  OR (role='student_guide' AND EXISTS (SELECT 1 FROM public.learning_lessons l WHERE l.id=lesson_id))
  OR (role='live_class' AND EXISTS (
      SELECT 1 FROM public.learning_lessons ll JOIN public.listings li ON li.course_id=ll.course_id
      JOIN public.enrollments e ON e.listing_id=li.id JOIN public.student_records s ON s.id=e.student_record_id
      WHERE ll.id=lesson_id AND (s.user_id=(select auth.uid()) OR s.parent_id=(select auth.uid()))
        AND public.active_course_enrollment(s.id, li.id))));
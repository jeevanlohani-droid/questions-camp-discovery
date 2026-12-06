REVOKE ALL ON public.moodle_activity_results FROM anon, authenticated, service_role;
COMMENT ON TABLE public.moodle_activity_results IS 'DEPRECATED: unused legacy result storage; no application integration or access';
DROP POLICY "Read links for readable weeks" ON public.delivery_links;
CREATE POLICY "Read links for readable weeks" ON public.delivery_links FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()),'admin'))
 OR ((select public.has_role((select auth.uid()),'teacher')) AND EXISTS (SELECT 1 FROM public.learning_lessons l WHERE l.id=lesson_id))
 OR (role IN ('student_guide','live_class') AND EXISTS (
 SELECT 1 FROM public.learning_lessons ll JOIN public.listings li ON li.course_id=ll.course_id
 JOIN public.enrollments e ON e.listing_id=li.id JOIN public.student_records s ON s.id=e.student_record_id
 WHERE ll.id=lesson_id AND (s.user_id=(select auth.uid()) OR s.parent_id=(select auth.uid()))
 AND public.active_course_enrollment(s.id,li.id))));
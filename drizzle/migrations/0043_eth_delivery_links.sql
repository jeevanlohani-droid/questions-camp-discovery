DROP POLICY "Payers, providers and admins read payments" ON public.payments;
CREATE POLICY "Payers, center providers and admins read payments" ON public.payments FOR SELECT TO authenticated
USING (user_id = (select auth.uid())
  OR ((select public.has_role((select auth.uid()),'center')) AND booking_request_id IN (SELECT id FROM public.booking_requests WHERE provider_id=(select auth.uid())))
  OR (select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.delivery_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('teacher_guide','course_plan','student_guide','live_class','test')),
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 120),
  delivery_system text NOT NULL DEFAULT 'moodle' CHECK (delivery_system IN ('moodle','eth')),
  external_ref text NOT NULL CHECK (length(external_ref) BETWEEN 1 AND 500),
  launch_mode text NOT NULL DEFAULT 'sso' CHECK (launch_mode IN ('sso','url')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX delivery_links_lesson_idx ON public.delivery_links(lesson_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_links TO authenticated;
GRANT ALL ON public.delivery_links TO service_role;
ALTER TABLE public.delivery_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read links for readable weeks" ON public.delivery_links FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()),'admin'))
  OR (EXISTS (SELECT 1 FROM public.learning_lessons l WHERE l.id=lesson_id)
      AND (role NOT IN ('teacher_guide','course_plan') OR (select public.has_role((select auth.uid()),'teacher')))));
CREATE POLICY "Admins insert links" ON public.delivery_links FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins update links" ON public.delivery_links FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins delete links" ON public.delivery_links FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.moodle_activity_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_record_id uuid NOT NULL REFERENCES public.student_records(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE CASCADE,
  external_ref text NOT NULL,
  external_attempt_id text NOT NULL,
  grade numeric,
  max_grade numeric,
  response jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz,
  received_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (external_ref, external_attempt_id)
);
CREATE INDEX moodle_results_student_idx ON public.moodle_activity_results(student_record_id);
GRANT SELECT ON public.moodle_activity_results TO authenticated;
GRANT ALL ON public.moodle_activity_results TO service_role;
ALTER TABLE public.moodle_activity_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family, class teacher and admins read results" ON public.moodle_activity_results FOR SELECT TO authenticated
USING ((select public.can_read_student(student_record_id)));
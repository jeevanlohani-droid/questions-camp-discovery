ALTER TABLE public.courses ADD COLUMN level_band text, ADD COLUMN lead_competencies text[] NOT NULL DEFAULT '{}', ADD COLUMN artifact_summary text NOT NULL DEFAULT '';
ALTER TABLE public.learning_lessons ADD COLUMN full_content jsonb;
CREATE TABLE public.course_content_imports (slug text PRIMARY KEY REFERENCES public.courses(slug), source_url text NOT NULL, source_sha256 text NOT NULL, request_id bigint, imported_at timestamptz);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.course_content_imports TO authenticated;
GRANT ALL ON public.course_content_imports TO service_role;
ALTER TABLE public.course_content_imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_content_import_select ON public.course_content_imports FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY admin_content_import_insert ON public.course_content_imports FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY admin_content_import_update ON public.course_content_imports FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
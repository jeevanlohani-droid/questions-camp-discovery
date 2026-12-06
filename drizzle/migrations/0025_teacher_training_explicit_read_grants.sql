REVOKE ALL ON public.teacher_training_modules FROM PUBLIC,anon,authenticated;
GRANT SELECT(id,stage,position,title) ON public.teacher_training_modules TO authenticated;
REVOKE ALL ON public.teacher_onboarding FROM PUBLIC,anon;
REVOKE ALL ON public.teacher_training_progress FROM PUBLIC,anon;
REVOKE INSERT,UPDATE,DELETE ON public.teacher_training_progress FROM authenticated;
CREATE OR REPLACE FUNCTION public.has_parent_agreement(_student uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT EXISTS (SELECT 1 FROM public.student_records s JOIN public.parent_agreements a ON a.student_record_id=s.id
 WHERE s.id=_student AND (s.parent_id=(select auth.uid()) OR s.user_id=(select auth.uid())));
$$;
REVOKE ALL ON FUNCTION public.has_parent_agreement(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_parent_agreement(uuid) TO authenticated,service_role;
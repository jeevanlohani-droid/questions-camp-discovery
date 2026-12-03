DROP POLICY "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public can view providers with published listings" ON public.profiles FOR SELECT TO anon
USING (id IN (SELECT provider_id FROM public.listings WHERE status = 'published'));
CREATE POLICY "Users view own, providers and booking counterparts" ON public.profiles FOR SELECT TO authenticated
USING (
  id = (select auth.uid())
  OR id IN (SELECT provider_id FROM public.listings WHERE status = 'published')
  OR id IN (SELECT family_id FROM public.booking_requests WHERE provider_id = (select auth.uid()))
  OR id IN (SELECT provider_id FROM public.booking_requests WHERE family_id = (select auth.uid()))
);
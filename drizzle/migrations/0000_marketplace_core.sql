CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  account_type text NOT NULL DEFAULT 'family' CHECK (account_type IN ('family','teacher','center')),
  city text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t text := coalesce(new.raw_user_meta_data->>'account_type','family');
BEGIN
  IF t NOT IN ('family','teacher','center') THEN t := 'family'; END IF;
  INSERT INTO public.profiles (id, display_name, account_type)
  VALUES (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1), ''), t);
  RETURN new;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'other',
  age_min int CHECK (age_min BETWEEN 0 AND 99),
  age_max int CHECK (age_max BETWEEN 0 AND 99),
  format text NOT NULL DEFAULT 'in_person' CHECK (format IN ('in_person','online','hybrid')),
  location text,
  price_cents int CHECK (price_cents >= 0),
  price_unit text NOT NULL DEFAULT 'total',
  start_date date,
  end_date date,
  schedule text,
  capacity int CHECK (capacity > 0),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listings_provider_idx ON public.listings (provider_id, created_at DESC);
CREATE INDEX listings_status_idx ON public.listings (status, created_at DESC);
GRANT SELECT ON public.listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listings TO authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads published listings" ON public.listings FOR SELECT TO anon USING (status = 'published');
CREATE POLICY "Read published or own listings" ON public.listings FOR SELECT TO authenticated USING (status = 'published' OR (select auth.uid()) = provider_id);
CREATE POLICY "Owners insert listings" ON public.listings FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = provider_id);
CREATE POLICY "Owners update listings" ON public.listings FOR UPDATE TO authenticated USING ((select auth.uid()) = provider_id) WITH CHECK ((select auth.uid()) = provider_id);
CREATE POLICY "Owners delete listings" ON public.listings FOR DELETE TO authenticated USING ((select auth.uid()) = provider_id);

CREATE TABLE public.booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  child_name text NOT NULL CHECK (char_length(child_name) BETWEEN 1 AND 80),
  child_age int CHECK (child_age BETWEEN 0 AND 99),
  contact_email text NOT NULL,
  message text,
  provider_note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_family_idx ON public.booking_requests (family_id, created_at DESC);
CREATE INDEX booking_provider_idx ON public.booking_requests (provider_id, created_at DESC);
CREATE INDEX booking_listing_idx ON public.booking_requests (listing_id);
GRANT SELECT, INSERT, UPDATE ON public.booking_requests TO authenticated;
GRANT ALL ON public.booking_requests TO service_role;
ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parties read requests" ON public.booking_requests FOR SELECT TO authenticated USING ((select auth.uid()) = family_id OR (select auth.uid()) = provider_id);
CREATE POLICY "Families create requests" ON public.booking_requests FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = family_id);
CREATE POLICY "Parties update requests" ON public.booking_requests FOR UPDATE TO authenticated USING ((select auth.uid()) = family_id OR (select auth.uid()) = provider_id) WITH CHECK ((select auth.uid()) = family_id OR (select auth.uid()) = provider_id);

CREATE OR REPLACE FUNCTION public.booking_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l record;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT provider_id, status INTO l FROM public.listings WHERE id = new.listing_id;
    IF l IS NULL OR l.status <> 'published' THEN RAISE EXCEPTION 'This listing is not open for requests'; END IF;
    IF l.provider_id = new.family_id THEN RAISE EXCEPTION 'You cannot request your own listing'; END IF;
    new.provider_id := l.provider_id;
    new.status := 'pending';
    new.provider_note := NULL;
    RETURN new;
  END IF;
  -- UPDATE: lock identity fields
  new.listing_id := old.listing_id; new.family_id := old.family_id; new.provider_id := old.provider_id;
  new.updated_at := now();
  IF auth.uid() = old.provider_id THEN
    new.child_name := old.child_name; new.child_age := old.child_age; new.contact_email := old.contact_email; new.message := old.message;
    IF new.status NOT IN ('pending','accepted','declined') AND new.status <> old.status THEN RAISE EXCEPTION 'Providers can only accept or decline'; END IF;
  ELSIF auth.uid() = old.family_id THEN
    new.provider_note := old.provider_note;
    IF new.status <> old.status AND new.status <> 'cancelled' THEN RAISE EXCEPTION 'Families can only cancel'; END IF;
  END IF;
  RETURN new;
END $$;
CREATE TRIGGER booking_guard_trg BEFORE INSERT OR UPDATE ON public.booking_requests FOR EACH ROW EXECUTE FUNCTION public.booking_guard();
REVOKE EXECUTE ON FUNCTION public.booking_guard() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
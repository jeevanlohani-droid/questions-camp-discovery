ALTER TABLE public.courses DROP CONSTRAINT courses_position_check;
ALTER TABLE public.courses ADD CONSTRAINT courses_position_check CHECK (position >= 1);
ALTER TABLE public.courses ADD CONSTRAINT courses_week_count_check CHECK (week_count BETWEEN 1 AND 52) NOT VALID;
CREATE OR REPLACE FUNCTION public.course_level_color() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  SELECT color INTO NEW.level_color FROM public.levels WHERE number = NEW.level_number;
  NEW.slug := lower(trim(NEW.slug));
  IF NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN RAISE EXCEPTION 'Course link name may use lowercase letters, numbers and hyphens only'; END IF;
  IF length(trim(NEW.title)) < 3 THEN RAISE EXCEPTION 'Course name is too short'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER course_level_color BEFORE INSERT OR UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION public.course_level_color();
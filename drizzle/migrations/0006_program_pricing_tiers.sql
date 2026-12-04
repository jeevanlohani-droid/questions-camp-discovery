CREATE TABLE public.program_pricing (level_number integer NOT NULL REFERENCES public.levels(number), modality text NOT NULL CHECK (modality IN ('online','in_person')), monthly_cents integer NOT NULL CHECK (monthly_cents > 0), months integer NOT NULL CHECK (months > 0), PRIMARY KEY(level_number,modality));
GRANT SELECT ON public.program_pricing TO anon,authenticated;
GRANT ALL ON public.program_pricing TO service_role;
ALTER TABLE public.program_pricing ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published program prices" ON public.program_pricing FOR SELECT TO anon,authenticated USING (level_number BETWEEN 1 AND 5);
INSERT INTO public.program_pricing(level_number,modality,monthly_cents,months) VALUES (1,'online',8000,3),(1,'in_person',12000,4),(2,'online',9000,3),(2,'in_person',12000,3),(3,'online',9000,3),(3,'in_person',12000,3),(4,'online',9000,3),(4,'in_person',12000,3),(5,'online',9000,3),(5,'in_person',12000,3);
ALTER TABLE public.listings ADD COLUMN billing_months integer;
UPDATE public.listings l SET price_cents=p.monthly_cents,price_unit='month',billing_months=p.months FROM public.courses c JOIN public.program_pricing p ON p.level_number=c.level_number WHERE l.course_id=c.id AND l.format=p.modality;
CREATE FUNCTION public.apply_program_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tier public.program_pricing;
BEGIN
 IF NEW.course_id IS NOT NULL THEN
 SELECT p.* INTO tier FROM public.courses c JOIN public.program_pricing p ON p.level_number=c.level_number WHERE c.id=NEW.course_id AND p.modality=NEW.format;
 IF FOUND THEN NEW.price_cents:=tier.monthly_cents; NEW.price_unit:='month'; NEW.billing_months:=tier.months;
 ELSE NEW.price_cents:=NULL; NEW.billing_months:=NULL; END IF;
 ELSE NEW.billing_months:=NULL;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_program_price() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER apply_program_price BEFORE INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.apply_program_price();
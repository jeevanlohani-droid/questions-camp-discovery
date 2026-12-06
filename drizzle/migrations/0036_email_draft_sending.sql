ALTER TABLE public.admin_agent_drafts ADD COLUMN recipient text, ADD COLUMN subject text, ADD COLUMN send_after timestamptz, ADD COLUMN approved_by uuid REFERENCES public.profiles(id), ADD COLUMN approved_at timestamptz, ADD COLUMN sent_at timestamptz, ADD COLUMN provider_message_id text, ADD COLUMN send_error text;
ALTER TABLE public.admin_agent_drafts DROP CONSTRAINT IF EXISTS admin_agent_drafts_status_check;
ALTER TABLE public.admin_agent_drafts ADD CONSTRAINT admin_agent_drafts_status_check CHECK (status IN ('draft','approved','sent','archived'));
CREATE INDEX admin_agent_drafts_approved_by_idx ON public.admin_agent_drafts(approved_by);
CREATE INDEX admin_agent_drafts_due_idx ON public.admin_agent_drafts(send_after) WHERE status = 'approved' AND sent_at IS NULL;
CREATE OR REPLACE FUNCTION public.guard_agent_email() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF OLD.sent_at IS NOT NULL OR OLD.status = 'sent' THEN
    IF current_user NOT IN ('service_role','postgres') THEN RAISE EXCEPTION 'Sent emails cannot be changed'; END IF;
    RETURN NEW;
  END IF;
  IF current_user NOT IN ('service_role','postgres') THEN
    IF NEW.status = 'sent' OR NEW.sent_at IS DISTINCT FROM OLD.sent_at OR NEW.provider_message_id IS DISTINCT FROM OLD.provider_message_id THEN RAISE EXCEPTION 'Only the sending service records delivery'; END IF;
    IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN NEW.approved_by := auth.uid(); NEW.approved_at := now(); END IF;
    IF NEW.status = 'approved' AND (OLD.body, OLD.subject, OLD.recipient) IS DISTINCT FROM (NEW.body, NEW.subject, NEW.recipient) AND OLD.status = 'approved' THEN NEW.status := 'draft'; NEW.approved_by := NULL; NEW.approved_at := NULL; END IF;
    IF NEW.status = 'draft' THEN NEW.approved_by := NULL; NEW.approved_at := NULL; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER agent_email_guard BEFORE UPDATE ON public.admin_agent_drafts FOR EACH ROW EXECUTE FUNCTION public.guard_agent_email();
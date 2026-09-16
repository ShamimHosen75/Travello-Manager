CREATE TYPE public.lead_source AS ENUM ('whatsapp','meta_ads','meta_leads','manual');
CREATE TYPE public.lead_status AS ENUM ('new','contacted','qualified','converted','lost');

CREATE TABLE public.marketing_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  source public.lead_source NOT NULL DEFAULT 'manual',
  external_id text,
  full_name text,
  phone text,
  email text,
  campaign_name text,
  ad_name text,
  form_name text,
  message text,
  status public.lead_status NOT NULL DEFAULT 'new',
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  raw jsonb,
  received_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX marketing_leads_external_key ON public.marketing_leads (organization_id, source, external_id) WHERE external_id IS NOT NULL;
CREATE INDEX marketing_leads_org_received ON public.marketing_leads (organization_id, received_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_leads TO authenticated;
GRANT ALL ON public.marketing_leads TO service_role;
ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read leads" ON public.marketing_leads FOR SELECT TO authenticated
  USING (organization_id IN (SELECT public.current_org_ids()));
CREATE POLICY "Client managers insert leads" ON public.marketing_leads FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT public.current_org_ids()) AND public.has_permission(auth.uid(), organization_id, 'client.manage'));
CREATE POLICY "Client managers update leads" ON public.marketing_leads FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT public.current_org_ids()) AND public.has_permission(auth.uid(), organization_id, 'client.manage'))
  WITH CHECK (organization_id IN (SELECT public.current_org_ids()) AND public.has_permission(auth.uid(), organization_id, 'client.manage'));
CREATE POLICY "Client managers delete leads" ON public.marketing_leads FOR DELETE TO authenticated
  USING (organization_id IN (SELECT public.current_org_ids()) AND public.has_permission(auth.uid(), organization_id, 'client.manage'));

CREATE TRIGGER marketing_leads_updated_at BEFORE UPDATE ON public.marketing_leads
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.marketing_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  delivery_id text,
  event text,
  payload jsonb NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX marketing_webhook_events_delivery ON public.marketing_webhook_events (provider, delivery_id) WHERE delivery_id IS NOT NULL;

GRANT ALL ON public.marketing_webhook_events TO service_role;
ALTER TABLE public.marketing_webhook_events ENABLE ROW LEVEL SECURITY;
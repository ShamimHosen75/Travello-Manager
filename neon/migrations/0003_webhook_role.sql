-- Trusted server role for the WhatsApp and Meta lead webhooks.
--
-- On Supabase the webhooks used the service_role key, which bypasses RLS on
-- every table. On Neon they connect directly to Postgres as a login role that
-- is a member of app_webhook. app_webhook has no table privileges at all; it
-- can only execute the three functions below, which do exactly what the
-- webhook handlers need.
--
-- Create the login role once per branch in the Neon Console (Roles), never
-- in a migration, so no password is committed:
--   GRANT app_webhook TO <login role>;
-- and put its connection string in the server-only env var
-- NEON_WEBHOOK_DATABASE_URL.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_webhook') THEN
    CREATE ROLE app_webhook NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO app_webhook;

-- Which organization a provider's deliveries belong to: the first agency that
-- marked the provider as connected (same rule as before; see the known gap
-- "webhook leads go to the first org").
CREATE OR REPLACE FUNCTION public.webhook_resolve_org(_provider text)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.integrations
  WHERE provider = _provider AND is_connected
  ORDER BY connected_at ASC NULLS LAST
  LIMIT 1
$$;

-- Store a raw delivery once. Returns 'stored' or 'duplicate'.
CREATE OR REPLACE FUNCTION public.webhook_record_delivery(
  _provider text, _delivery_id text, _event text, _payload jsonb, _organization_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.marketing_webhook_events (provider, delivery_id, event, payload, organization_id)
  VALUES (_provider, _delivery_id, _event, coalesce(_payload, 'null'::jsonb), _organization_id);
  RETURN 'stored';
EXCEPTION WHEN unique_violation THEN
  RETURN 'duplicate';
END $$;

-- Insert a lead; with an external id, a repeat delivery is ignored.
CREATE OR REPLACE FUNCTION public.webhook_upsert_lead(
  _organization_id uuid, _source public.lead_source, _external_id text,
  _full_name text, _phone text, _email text, _campaign_name text, _ad_name text,
  _form_name text, _message text, _raw jsonb, _received_at timestamptz)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = _organization_id) THEN
    RAISE EXCEPTION 'Unknown organization';
  END IF;
  INSERT INTO public.marketing_leads (
    organization_id, source, external_id, full_name, phone, email,
    campaign_name, ad_name, form_name, message, raw, received_at)
  VALUES (
    _organization_id, _source, _external_id, _full_name, _phone, _email,
    _campaign_name, _ad_name, _form_name, _message, _raw, coalesce(_received_at, now()))
  ON CONFLICT (organization_id, source, external_id) WHERE external_id IS NOT NULL DO NOTHING;
END $$;

REVOKE ALL ON FUNCTION public.webhook_resolve_org(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.webhook_record_delivery(text, text, text, jsonb, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.webhook_upsert_lead(uuid, public.lead_source, text, text, text, text, text, text, text, text, jsonb, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.webhook_resolve_org(text) TO app_webhook;
GRANT EXECUTE ON FUNCTION public.webhook_record_delivery(text, text, text, jsonb, uuid) TO app_webhook;
GRANT EXECUTE ON FUNCTION public.webhook_upsert_lead(uuid, public.lead_source, text, text, text, text, text, text, text, text, jsonb, timestamptz) TO app_webhook;

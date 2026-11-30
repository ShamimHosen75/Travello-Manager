-- Restrict direct table writes on financial and audited records.
--
-- Why: every create/update of these rows in the app goes through a
-- SECURITY DEFINER RPC (create_ticket, ticket_lifecycle_action,
-- create_visa_application, create_booking, create_client, create_supplier,
-- create_account, update_account, create_financial_account,
-- update_financial_account, set_account_mapping, ...) that checks the
-- permission, writes the journal entry and the audit log in one transaction.
--
-- The RLS policies below additionally allowed any member holding the right
-- permission to INSERT/UPDATE the same tables directly through the public
-- PostgREST API with the publishable key and their own session. That path
-- skips the RPCs, so a user could, for example:
--   * change a ticket's selling_price, supplier_cost or status with no
--     journal entry (books and ticket no longer agree);
--   * insert ticket_transactions / visa_transactions rows that never happened;
--   * insert forged rows into audit_logs;
--   * point a ticket or booking at a client UUID from another organization
--     (the direct insert path has no same-org check on referenced rows).
--
-- The app never uses these direct paths (verified: src/ only writes directly
-- to passengers, teams, team_members, integrations, webhooks and
-- marketing_leads). SELECT policies are unchanged, and SECURITY DEFINER
-- functions are not affected by RLS, so all existing features keep working.
-- packages / invoices / payments / journals were already RPC-only.

DROP POLICY IF EXISTS "members write logs" ON public.audit_logs;

DROP POLICY IF EXISTS "members create tickets" ON public.tickets;
DROP POLICY IF EXISTS "members update tickets" ON public.tickets;
DROP POLICY IF EXISTS "ticket txns insertable in org" ON public.ticket_transactions;

DROP POLICY IF EXISTS "visa create" ON public.visa_applications;
DROP POLICY IF EXISTS "visa update" ON public.visa_applications;
DROP POLICY IF EXISTS "visa txn create" ON public.visa_transactions;

DROP POLICY IF EXISTS "members create bookings" ON public.bookings;
DROP POLICY IF EXISTS "members update bookings" ON public.bookings;

DROP POLICY IF EXISTS "members create clients" ON public.clients;
DROP POLICY IF EXISTS "members update clients" ON public.clients;

DROP POLICY IF EXISTS "suppliers insertable in org" ON public.suppliers;
DROP POLICY IF EXISTS "suppliers updatable in org" ON public.suppliers;

DROP POLICY IF EXISTS "accountants add accounts" ON public.accounts;
DROP POLICY IF EXISTS "accountants update accounts" ON public.accounts;

DROP POLICY IF EXISTS "accountants add financial accounts" ON public.financial_accounts;
DROP POLICY IF EXISTS "accountants update financial accounts" ON public.financial_accounts;

DROP POLICY IF EXISTS "settings managers add account mappings" ON public.account_mappings;
DROP POLICY IF EXISTS "settings managers change account mappings" ON public.account_mappings;

-- has_permission(user, org, code) is SECURITY DEFINER and was callable for any
-- user id, letting one member probe another member's permissions. Policies and
-- RPCs always pass auth.uid(); keep that working and refuse other user ids.
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _org uuid, _code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.role() = 'service_role')
     AND EXISTS (
       SELECT 1
       FROM public.org_members m
       JOIN public.role_permissions rp ON rp.role_id = m.role_id
       WHERE m.user_id = _user_id
         AND m.organization_id = _org
         AND m.is_active
         AND rp.permission_code = _code
     );
$$;

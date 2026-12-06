-- Branch isolation, enforced in PostgreSQL.
--
-- Before this migration branch_id existed on 14 tables, but no policy or RPC
-- checked it: every member of an organization saw every branch.
--
-- Rule (agreed default, 2026-12-06):
--   * A member with org_members.branch_id = NULL, or whose role holds the new
--     'branch.all_access' permission (owner and admin by default), sees and
--     writes every branch.
--   * Any other member is branch-restricted: they see and write only rows of
--     their own branch.
--   * Rows with branch_id = NULL:
--       - "shared" tables (clients, suppliers, marketing_leads, teams):
--         visible to everyone in the organization;
--       - financial and operational tables (bookings, tickets, visas,
--         packages, invoices, payments, bills, journals): head-office rows,
--         visible only to unrestricted members. Fails closed.
--
-- Enforcement:
--   1. RESTRICTIVE RLS policies (ANDed with the existing permissive ones) on
--      the 13 business tables and on their child tables, for direct access
--      through the Data API and for the security_invoker views.
--   2. A BEFORE INSERT/UPDATE/DELETE trigger on the 13 business tables. RPCs
--      are SECURITY DEFINER and bypass RLS, but triggers still fire inside
--      them, so an RPC can never create or change a row in another branch for
--      a branch-restricted caller. On insert, a NULL branch_id is filled with
--      the caller's branch.
--   3. dashboard_kpis, dashboard_charts and list_expenses become SECURITY
--      INVOKER, so their totals are computed under the caller's RLS (and so
--      only over the branches the caller can see).
-- Trusted server code with no end-user JWT (auth.uid() IS NULL) is not
-- branch-restricted; it has its own narrow grants (see 0003).

-- 1. Permission ----------------------------------------------------------
INSERT INTO public.permissions (code, category, description)
VALUES ('branch.all_access', 'users', 'See and work in every branch')
ON CONFLICT (code) DO NOTHING;

-- seed_org_defaults gives owner and admin every permission that exists when an
-- organization is created, so new organizations get it automatically. Add it
-- to the owner and admin roles of existing organizations.
INSERT INTO public.role_permissions (role_id, permission_code)
SELECT r.id, 'branch.all_access' FROM public.roles r WHERE r.slug IN ('owner', 'admin')
ON CONFLICT DO NOTHING;

-- 2. Helpers -------------------------------------------------------------
-- The caller's branch restriction in an organization: NULL = unrestricted.
CREATE OR REPLACE FUNCTION public.caller_branch_restriction(_org uuid)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.branch_id
  FROM public.org_members m
  WHERE m.user_id = auth.uid()
    AND m.organization_id = _org
    AND m.is_active
    AND m.branch_id IS NOT NULL
    AND NOT public.has_permission(auth.uid(), _org, 'branch.all_access')
$$;

CREATE OR REPLACE FUNCTION public.can_access_branch(_org uuid, _branch uuid, _shared_when_null boolean)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.org_members m
                 WHERE m.user_id = auth.uid() AND m.organization_id = _org AND m.is_active)
     AND (
       public.caller_branch_restriction(_org) IS NULL
       OR public.caller_branch_restriction(_org) = _branch
       OR (_branch IS NULL AND _shared_when_null)
     )
$$;

-- 3. Write guard trigger ------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_branch_scope()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_restricted uuid;
  v_shared boolean := TG_ARGV[0]::boolean;
BEGIN
  -- Trusted server paths (no end-user JWT) are not branch-restricted.
  IF auth.uid() IS NULL THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_restricted := public.caller_branch_restriction(OLD.organization_id);
    IF v_restricted IS NOT NULL
       AND OLD.branch_id IS DISTINCT FROM v_restricted
       AND NOT (OLD.branch_id IS NULL AND v_shared) THEN
      RAISE EXCEPTION 'Not allowed: this record belongs to another branch' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  v_restricted := public.caller_branch_restriction(NEW.organization_id);
  IF v_restricted IS NOT NULL THEN
    IF TG_OP = 'INSERT' AND NEW.branch_id IS NULL THEN
      NEW.branch_id := v_restricted;
    END IF;
    -- On update a shared (NULL) row may stay shared; any other value must be the caller's branch.
    IF NEW.branch_id IS DISTINCT FROM v_restricted
       AND NOT (TG_OP = 'UPDATE' AND v_shared AND NEW.branch_id IS NULL AND OLD.branch_id IS NULL) THEN
      RAISE EXCEPTION 'Not allowed: you can only work in your own branch' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- 4. Policies and triggers on the business tables -------------------------
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN SELECT * FROM (VALUES
      ('clients', true), ('suppliers', true), ('marketing_leads', true), ('teams', true),
      ('bookings', false), ('tickets', false), ('visa_applications', false), ('packages', false),
      ('invoices', false), ('client_payments', false), ('supplier_bills', false),
      ('supplier_payments', false), ('journal_entries', false)
    ) AS v(tbl, shared)
  LOOP
    EXECUTE format(
      'CREATE POLICY "branch scope" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated '
      'USING (public.can_access_branch(organization_id, branch_id, %L)) '
      'WITH CHECK (public.can_access_branch(organization_id, branch_id, %L))',
      t.tbl, t.shared, t.shared);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE OR DELETE ON public.%I '
      'FOR EACH ROW EXECUTE FUNCTION public.enforce_branch_scope(%L)',
      t.tbl || '_branch_scope', t.tbl, t.shared);
  END LOOP;
END $$;

-- 5. Child tables follow their parent's visibility ------------------------
-- The EXISTS subqueries run under the caller's RLS, so a child row is visible
-- (and writable) only when its parent row is.
CREATE POLICY "branch scope" ON public.booking_transactions AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings p WHERE p.id = booking_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.bookings p WHERE p.id = booking_id));
CREATE POLICY "branch scope" ON public.invoice_items AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.invoices p WHERE p.id = invoice_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.invoices p WHERE p.id = invoice_id));
CREATE POLICY "branch scope" ON public.journal_entry_lines AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.journal_entries p WHERE p.id = entry_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.journal_entries p WHERE p.id = entry_id));
CREATE POLICY "branch scope" ON public.package_transactions AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.packages p WHERE p.id = package_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.packages p WHERE p.id = package_id));
CREATE POLICY "branch scope" ON public.passengers AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.clients p WHERE p.id = client_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.clients p WHERE p.id = client_id));
CREATE POLICY "branch scope" ON public.payment_allocations AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.client_payments p WHERE p.id = payment_id)
         AND EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.client_payments p WHERE p.id = payment_id)
         AND EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id));
CREATE POLICY "branch scope" ON public.supplier_bill_items AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.supplier_bills p WHERE p.id = bill_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.supplier_bills p WHERE p.id = bill_id));
CREATE POLICY "branch scope" ON public.supplier_payment_allocations AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.supplier_payments p WHERE p.id = payment_id)
         AND EXISTS (SELECT 1 FROM public.supplier_bills b WHERE b.id = bill_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.supplier_payments p WHERE p.id = payment_id)
         AND EXISTS (SELECT 1 FROM public.supplier_bills b WHERE b.id = bill_id));
CREATE POLICY "branch scope" ON public.team_members AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.teams p WHERE p.id = team_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.teams p WHERE p.id = team_id));
CREATE POLICY "branch scope" ON public.ticket_transactions AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tickets p WHERE p.id = ticket_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tickets p WHERE p.id = ticket_id));
CREATE POLICY "branch scope" ON public.visa_transactions AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.visa_applications p WHERE p.id = application_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.visa_applications p WHERE p.id = application_id));

-- 6. Report RPCs compute under the caller's RLS ---------------------------
-- They only read tables the caller can already SELECT and still check
-- report permissions themselves.
ALTER FUNCTION public.dashboard_kpis(uuid, date) SECURITY INVOKER;
ALTER FUNCTION public.dashboard_charts(uuid, integer) SECURITY INVOKER;
ALTER FUNCTION public.list_expenses(uuid, date, date) SECURITY INVOKER;

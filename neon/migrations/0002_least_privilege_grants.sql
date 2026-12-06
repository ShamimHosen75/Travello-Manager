-- Least-privilege grants for the Neon Data API roles.
--
-- Supabase gave anon and authenticated ALL privileges on every table and left
-- RLS to do the filtering. Here:
--   * anonymous (requests with no JWT role claim) gets nothing: the app has
--     no signed-out data access.
--   * authenticated gets SELECT on every table and view, and INSERT, UPDATE or
--     DELETE only where an RLS policy allows that command. Never TRUNCATE
--     (it bypasses RLS), REFERENCES or TRIGGER.
--   * Functions: nothing for PUBLIC; authenticated may execute the app RPCs and
--     the helpers that RLS policies call. Internal helpers stay private.
-- Financial tables (invoices, payments, bills, journals, tickets, ...) are
-- SELECT-only: every write goes through the SECURITY DEFINER RPCs.

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anonymous, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anonymous, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anonymous, authenticated;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO authenticated;

-- New objects get no implicit grants: each migration grants what it needs.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Tables and views
GRANT SELECT ON public.account_mappings TO authenticated;
GRANT SELECT ON public.accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.airline_fares TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.airlines TO authenticated;
GRANT SELECT, UPDATE ON public.api_keys TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT ON public.booking_transactions TO authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.branches TO authenticated;
GRANT SELECT ON public.client_payments TO authenticated;
GRANT SELECT ON public.clients TO authenticated;
GRANT SELECT ON public.document_sequences TO authenticated;
GRANT SELECT ON public.financial_accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.integrations TO authenticated;
GRANT SELECT ON public.invoice_items TO authenticated;
GRANT SELECT ON public.invoices TO authenticated;
GRANT SELECT ON public.journal_entries TO authenticated;
GRANT SELECT ON public.journal_entry_lines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_leads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.org_members TO authenticated;
GRANT SELECT, UPDATE ON public.organizations TO authenticated;
GRANT SELECT ON public.package_transactions TO authenticated;
GRANT SELECT ON public.packages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.passengers TO authenticated;
GRANT SELECT ON public.payment_allocations TO authenticated;
GRANT SELECT ON public.permissions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.role_permissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.roles TO authenticated;
GRANT SELECT ON public.supplier_bill_items TO authenticated;
GRANT SELECT ON public.supplier_bills TO authenticated;
GRANT SELECT ON public.supplier_payment_allocations TO authenticated;
GRANT SELECT ON public.supplier_payments TO authenticated;
GRANT SELECT ON public.suppliers TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.team_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teams TO authenticated;
GRANT SELECT ON public.ticket_transactions TO authenticated;
GRANT SELECT ON public.tickets TO authenticated;
GRANT SELECT ON public.visa_applications TO authenticated;
GRANT SELECT ON public.visa_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhooks TO authenticated;
GRANT SELECT ON public.v_client_ledger TO authenticated;
GRANT SELECT ON public.v_client_receivables TO authenticated;
GRANT SELECT ON public.v_client_statement TO authenticated;
GRANT SELECT ON public.v_invoice_balances TO authenticated;
GRANT SELECT ON public.v_journal_lines TO authenticated;
GRANT SELECT ON public.v_supplier_bill_balances TO authenticated;
GRANT SELECT ON public.v_supplier_ledger TO authenticated;
GRANT SELECT ON public.v_supplier_payables TO authenticated;
GRANT SELECT ON public.v_supplier_statement TO authenticated;
GRANT SELECT ON public.v_trial_balance TO authenticated;
GRANT SELECT ON public.v_visa_ledger TO authenticated;

-- marketing_webhook_events: written and read only by the webhook role (0003).

-- Functions the app calls (RPCs) and helpers used by RLS policies
GRANT EXECUTE ON FUNCTION public.booking_lifecycle_action(_org uuid, _booking_id uuid, _action booking_txn_type, _txn_date date, _hold_deadline timestamp with time zone, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.caller_branch_restriction(_org uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_branch(_org uuid, _branch uuid, _shared_when_null boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_account(_org uuid, _code text, _name text, _type account_type, _parent_id uuid, _currency character) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_airline(_org uuid, _name text, _iata_code text, _icao_code text, _country text, _default_supplier_id uuid, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_api_key(_org uuid, _name text, _environment text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(_org uuid, _client_id uuid, _passenger_id uuid, _airline_id uuid, _pnr text, _gds text, _cabin_class cabin_class, _trip_type trip_type, _origin text, _destination text, _pax integer, _booking_date date, _departure_date date, _return_date date, _hold_deadline timestamp with time zone, _quoted_fare numeric, _estimated_cost numeric, _status booking_status, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_with_hotel(_org uuid, _client_id uuid, _passenger_id uuid, _airline_id uuid, _pnr text, _gds text, _cabin_class cabin_class, _trip_type trip_type, _origin text, _destination text, _pax integer, _booking_date date, _departure_date date, _return_date date, _hold_deadline timestamp with time zone, _quoted_fare numeric, _estimated_cost numeric, _status booking_status, _remarks text, _hotel_name text, _hotel_check_in date, _hotel_check_out date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_client(_org uuid, _name text, _type client_type, _phone text, _email text, _company text, _address text, _country text, _opening_balance numeric, _credit_limit numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_client_payment(_org uuid, _client_id uuid, _amount numeric, _financial_account_id uuid, _allocations jsonb, _received_at date, _method payment_method, _reference text, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_financial_account(_org uuid, _name text, _kind financial_account_kind, _account_id uuid, _bank_name text, _account_no text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invoice(_org uuid, _client_id uuid, _items jsonb, _invoice_date date, _due_date date, _reference text, _discount numeric, _tax numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invoice_from_sales(_org uuid, _client_id uuid, _ticket_ids uuid[], _visa_ids uuid[], _package_ids uuid[], _invoice_date date, _due_date date, _reference text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_manual_journal(_org uuid, _entry_date date, _memo text, _lines jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_organization(_name text, _full_name text, _base_currency character, _country text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_package(_org uuid, _client_id uuid, _title text, _passenger_id uuid, _supplier_id uuid, _destination text, _package_type text, _pax integer, _start_date date, _end_date date, _booking_date date, _hotel_cost numeric, _transport_cost numeric, _other_cost numeric, _supplier_fee numeric, _service_charge numeric, _discount numeric, _direct_expense numeric, _selling_price numeric, _status package_status, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_role(_org uuid, _name text, _description text, _copy_from uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier(_org uuid, _name text, _type supplier_type, _contact_person text, _phone text, _email text, _address text, _country text, _opening_balance numeric, _credit_limit numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier_bill(_org uuid, _supplier_id uuid, _items jsonb, _bill_date date, _due_date date, _reference text, _discount numeric, _tax numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier_bill_from_packages(_org uuid, _supplier_id uuid, _package_ids uuid[], _bill_date date, _due_date date, _reference text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier_bill_from_tickets(_org uuid, _supplier_id uuid, _ticket_ids uuid[], _bill_date date, _due_date date, _reference text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier_bill_from_visas(_org uuid, _supplier_id uuid, _visa_ids uuid[], _bill_date date, _due_date date, _reference text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_supplier_payment(_org uuid, _supplier_id uuid, _amount numeric, _financial_account_id uuid, _allocations jsonb, _paid_at date, _method payment_method, _reference text, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_ticket(_org uuid, _client_id uuid, _passenger_id uuid, _pnr text, _airline_id uuid, _airline_name text, _airline_iata text, _gds text, _cabin_class cabin_class, _origin text, _destination text, _trip_type trip_type, _issue_date date, _departure_date date, _return_date date, _supplier_base_fare numeric, _supplier_tax numeric, _supplier_fee numeric, _service_charge numeric, _discount numeric, _direct_expense numeric, _selling_price numeric, _status ticket_status, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_ticket_quick(_org uuid, _client_id uuid, _passenger_id uuid, _pnr text, _airline_name text, _origin text, _destination text, _trip_type trip_type, _departure_date date, _supplier_cost numeric, _service_charge numeric, _discount numeric, _selling_price numeric, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_visa_application(_org uuid, _client_id uuid, _country text, _passenger_id uuid, _supplier_id uuid, _visa_type text, _entry_type text, _embassy text, _supplier_ref text, _applied_date date, _expected_date date, _embassy_fee numeric, _supplier_fee numeric, _service_charge numeric, _discount numeric, _direct_expense numeric, _selling_price numeric, _status visa_status, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_org_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION public.dashboard_charts(_org uuid, _months integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dashboard_kpis(_org uuid, _month date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(_user_id uuid, _org uuid, _code text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.issue_ticket_from_booking(_org uuid, _booking_id uuid, _supplier_base_fare numeric, _supplier_tax numeric, _supplier_fee numeric, _service_charge numeric, _discount numeric, _direct_expense numeric, _selling_price numeric, _issue_date date, _remarks text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_expenses(_org uuid, _from date, _to date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.package_lifecycle_action(_org uuid, _package_id uuid, _action package_txn_type, _txn_date date, _penalty numeric, _supplier_fee numeric, _agency_service_charge numeric, _customer_charge numeric, _refundable_amount numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_invoice(_org uuid, _invoice_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_supplier_bill(_org uuid, _bill_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_expense(_org uuid, _expense_account_id uuid, _financial_account_id uuid, _amount numeric, _expense_date date, _memo text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_journal(_org uuid, _entry_id uuid, _reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_api_key(_org uuid, _key_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_account_mapping(_org uuid, _key text, _account_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_member_active(_org uuid, _member uuid, _active boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_member_branch(_org uuid, _member uuid, _branch uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_member_role(_org uuid, _member uuid, _role uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_role_permissions(_org uuid, _role uuid, _codes text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ticket_lifecycle_action(_org uuid, _ticket_id uuid, _action ticket_txn_type, _txn_date date, _fare_difference numeric, _airline_penalty numeric, _supplier_fee numeric, _agency_service_charge numeric, _customer_charge numeric, _refundable_amount numeric, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_account(_org uuid, _account_id uuid, _name text, _code text, _parent_id uuid, _is_active boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_financial_account(_org uuid, _financial_account_id uuid, _name text, _account_id uuid, _bank_name text, _account_no text, _is_active boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_airline_fare(_org uuid, _airline_id uuid, _origin text, _destination text, _cabin_class cabin_class, _trip_type trip_type, _supplier_base_fare numeric, _supplier_tax numeric, _supplier_fee numeric, _selling_price numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.visa_lifecycle_action(_org uuid, _application_id uuid, _action visa_txn_type, _txn_date date, _penalty numeric, _supplier_fee numeric, _agency_service_charge numeric, _customer_charge numeric, _refundable_amount numeric, _visa_number text, _visa_issue_date date, _visa_expiry_date date, _notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.void_invoice(_org uuid, _invoice_id uuid, _reason text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.void_supplier_bill(_org uuid, _bill_id uuid, _reason text) TO authenticated;

--
-- Travello Manager: Neon baseline schema.
--
-- The 21 supabase/migrations files and drizzle/migrations 0000-0004, applied
-- in order and dumped schema-only (pg_dump 16 --no-owner --no-acl -n public),
-- plus the permission catalog seed. Edits from the plain dump, all for Neon:
--   * no CREATE SCHEMA public; pgcrypto is created in schema "extensions";
--   * has_permission(): the auth.role() = 'service_role' bypass is removed
--     (Neon has no service_role; trusted server code uses app_webhook, 0003);
--   * create_organization(): the email comes from the verified JWT claim
--     (auth.session() ->> 'email', pg_session_jwt) instead of auth.users;
--   * the 5 foreign keys to auth.users(id) now reference public.profiles(id);
--   * the 17 policies that applied to PUBLIC now apply TO authenticated.
-- auth.uid() is kept: on Neon, pg_session_jwt provides it from the JWT sub.
-- Grants are not in this file; see 0002.
--

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

-- Neon provides the public schema. pgcrypto lives in "extensions" (as on
-- Supabase) so functions that pin search_path = public, extensions keep working.
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;


--
-- Name: account_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.account_type AS ENUM (
    'asset',
    'liability',
    'equity',
    'revenue',
    'cost_of_sales',
    'expense'
);


--
-- Name: bill_item_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.bill_item_type AS ENUM (
    'ticket',
    'visa',
    'package',
    'other'
);


--
-- Name: booking_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.booking_status AS ENUM (
    'inquiry',
    'held',
    'confirmed',
    'ticketed',
    'expired',
    'cancelled'
);


--
-- Name: booking_txn_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.booking_txn_type AS ENUM (
    'create',
    'hold',
    'confirm',
    'ticket',
    'expire',
    'cancel'
);


--
-- Name: cabin_class; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.cabin_class AS ENUM (
    'economy',
    'premium_economy',
    'business',
    'first'
);


--
-- Name: client_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.client_type AS ENUM (
    'individual',
    'corporate',
    'agent',
    'sub_agent'
);


--
-- Name: doc_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.doc_status AS ENUM (
    'draft',
    'posted',
    'void',
    'cancelled'
);


--
-- Name: financial_account_kind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.financial_account_kind AS ENUM (
    'cash',
    'bank',
    'mobile'
);


--
-- Name: journal_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.journal_status AS ENUM (
    'draft',
    'posted',
    'reversed'
);


--
-- Name: lead_source; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.lead_source AS ENUM (
    'whatsapp',
    'meta_ads',
    'meta_leads',
    'manual'
);


--
-- Name: lead_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.lead_status AS ENUM (
    'new',
    'contacted',
    'qualified',
    'converted',
    'lost'
);


--
-- Name: org_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.org_status AS ENUM (
    'active',
    'suspended',
    'trial'
);


--
-- Name: package_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.package_status AS ENUM (
    'draft',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'refunded'
);


--
-- Name: package_txn_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.package_txn_type AS ENUM (
    'create',
    'confirm',
    'start',
    'complete',
    'cancel',
    'refund'
);


--
-- Name: party_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.party_status AS ENUM (
    'active',
    'inactive',
    'blocked'
);


--
-- Name: payment_method; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_method AS ENUM (
    'cash',
    'bank',
    'mobile',
    'card',
    'cheque',
    'gateway'
);


--
-- Name: settlement_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.settlement_status AS ENUM (
    'unpaid',
    'partial',
    'paid'
);


--
-- Name: supplier_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.supplier_type AS ENUM (
    'airline',
    'gds',
    'visa',
    'hotel',
    'tour_operator',
    'transport',
    'other'
);


--
-- Name: ticket_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.ticket_status AS ENUM (
    'booked',
    'issued',
    'reissued',
    'void',
    'cancelled',
    'refund_requested',
    'refunded'
);


--
-- Name: ticket_txn_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.ticket_txn_type AS ENUM (
    'issue',
    'reissue',
    'void',
    'cancel',
    'refund_request',
    'refund'
);


--
-- Name: trip_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.trip_type AS ENUM (
    'oneway',
    'round',
    'multicity'
);


--
-- Name: visa_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.visa_status AS ENUM (
    'draft',
    'submitted',
    'in_process',
    'approved',
    'rejected',
    'delivered',
    'cancelled',
    'refunded'
);


--
-- Name: visa_txn_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.visa_txn_type AS ENUM (
    'create',
    'submit',
    'process',
    'approve',
    'reject',
    'deliver',
    'cancel',
    'refund'
);


--
-- Name: account_id_by_code(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.account_id_by_code(_org uuid, _code text) RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select id from public.accounts where organization_id = _org and code = _code limit 1
$$;


--
-- Name: airline_fare_org_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.airline_fare_org_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not exists (
    select 1 from public.airlines a
    where a.id = new.airline_id and a.organization_id = new.organization_id
  ) then
    raise exception 'airline not found in this organization';
  end if;
  new.origin := upper(new.origin);
  new.destination := upper(new.destination);
  return new;
end;
$$;


--
-- Name: booking_lifecycle_action(uuid, uuid, public.booking_txn_type, date, timestamp with time zone, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.booking_lifecycle_action(_org uuid, _booking_id uuid, _action public.booking_txn_type, _txn_date date DEFAULT CURRENT_DATE, _hold_deadline timestamp with time zone DEFAULT NULL::timestamp with time zone, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  b public.bookings;
  v_to public.booking_status;
  v_txn uuid;
  v_perm text;
begin
  if _action = 'cancel' then v_perm := 'ticket.cancel'; else v_perm := 'ticket.update'; end if;
  if not public.has_permission(auth.uid(), _org, v_perm) then
    raise exception 'permission denied: %', v_perm;
  end if;
  if _action in ('create','ticket') then
    raise exception 'this action is not available here';
  end if;

  select * into b from public.bookings
   where id = _booking_id and organization_id = _org for update;
  if b.id is null then raise exception 'booking not found'; end if;

  v_to := case _action
    when 'hold' then 'held'::public.booking_status
    when 'confirm' then 'confirmed'::public.booking_status
    when 'expire' then 'expired'::public.booking_status
    when 'cancel' then 'cancelled'::public.booking_status
  end;

  if b.status in ('ticketed','expired','cancelled') then
    raise exception 'a % booking cannot change any more', b.status;
  end if;
  if _action = 'hold' and b.status <> 'inquiry' then
    raise exception 'only an inquiry can be put on hold';
  end if;
  if _action = 'confirm' and b.status not in ('inquiry','held') then
    raise exception 'only an inquiry or held booking can be confirmed';
  end if;

  update public.bookings
     set status = v_to,
         hold_deadline = case when _action = 'hold' then coalesce(_hold_deadline, hold_deadline) else hold_deadline end,
         updated_by = auth.uid()
   where id = _booking_id;

  insert into public.booking_transactions (organization_id, booking_id, txn_type, txn_date, from_status, to_status, notes, created_by)
  values (_org, _booking_id, _action, coalesce(_txn_date, current_date), b.status, v_to, nullif(trim(_notes), ''), auth.uid())
  returning id into v_txn;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'booking.' || _action::text, 'bookings', _booking_id,
          jsonb_build_object('status', b.status), jsonb_build_object('status', v_to));

  return v_txn;
end;
$$;


--
-- Name: create_account(uuid, text, text, public.account_type, uuid, character); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_account(_org uuid, _code text, _name text, _type public.account_type, _parent_id uuid DEFAULT NULL::uuid, _currency character DEFAULT NULL::bpchar) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  if coalesce(trim(_code),'') = '' then raise exception 'account code is required'; end if;
  if coalesce(trim(_name),'') = '' then raise exception 'account name is required'; end if;
  if exists (select 1 from public.accounts where organization_id = _org and code = trim(_code)) then
    raise exception 'account code % already exists', trim(_code);
  end if;
  if _parent_id is not null and not exists (
      select 1 from public.accounts where id = _parent_id and organization_id = _org) then
    raise exception 'parent account not found in organization';
  end if;

  insert into public.accounts (organization_id, code, name, type, parent_id, currency, is_system, is_active)
  values (_org, trim(_code), trim(_name), _type, _parent_id, _currency, false, true)
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'account.create', 'accounts', v_id,
          jsonb_build_object('code', trim(_code), 'name', trim(_name), 'type', _type));
  return v_id;
end;
$$;


--
-- Name: create_airline(uuid, text, text, text, text, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_airline(_org uuid, _name text, _iata_code text DEFAULT NULL::text, _icao_code text DEFAULT NULL::text, _country text DEFAULT NULL::text, _default_supplier_id uuid DEFAULT NULL::uuid, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  if coalesce(btrim(_name),'') = '' then
    raise exception 'airline name is required';
  end if;
  if _default_supplier_id is not null and not exists (
    select 1 from public.suppliers s where s.id = _default_supplier_id and s.organization_id = _org
  ) then
    raise exception 'supplier not found in this organization';
  end if;

  insert into public.airlines (organization_id, name, iata_code, icao_code, country,
    default_supplier_id, notes, created_by)
  values (_org, btrim(_name), upper(nullif(btrim(_iata_code),'')), upper(nullif(btrim(_icao_code),'')),
    nullif(btrim(_country),''), _default_supplier_id, nullif(btrim(_notes),''), auth.uid())
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'airline.create', 'airlines', v_id,
          jsonb_build_object('name', btrim(_name), 'iata_code', upper(nullif(btrim(_iata_code),''))));

  return v_id;
end;
$$;


--
-- Name: create_api_key(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_api_key(_org uuid, _name text, _environment text DEFAULT 'live'::text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'extensions'
    AS $$
declare _key text; _prefix text;
begin
  if not has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'Not allowed to manage API keys';
  end if;
  if _environment not in ('live','test') then raise exception 'Invalid environment'; end if;
  _prefix := 'tm_' || _environment || '_' || substr(encode(gen_random_bytes(4), 'hex'), 1, 4);
  _key := _prefix || encode(gen_random_bytes(20), 'hex');
  insert into api_keys (organization_id, name, environment, key_prefix, key_hash, created_by)
  values (_org, coalesce(nullif(btrim(_name),''),'API key'), _environment, _prefix,
          encode(sha256(_key::bytea), 'hex'), auth.uid());
  insert into audit_logs (organization_id, user_id, action, entity_type, new_data)
  values (_org, auth.uid(), 'api_key.create', 'api_keys', jsonb_build_object('name', _name, 'environment', _environment));
  return _key;
end $$;


--
-- Name: create_booking(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamp with time zone, numeric, numeric, public.booking_status, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_booking(_org uuid, _client_id uuid, _passenger_id uuid DEFAULT NULL::uuid, _airline_id uuid DEFAULT NULL::uuid, _pnr text DEFAULT NULL::text, _gds text DEFAULT NULL::text, _cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class, _trip_type public.trip_type DEFAULT 'oneway'::public.trip_type, _origin text DEFAULT NULL::text, _destination text DEFAULT NULL::text, _pax integer DEFAULT 1, _booking_date date DEFAULT CURRENT_DATE, _departure_date date DEFAULT NULL::date, _return_date date DEFAULT NULL::date, _hold_deadline timestamp with time zone DEFAULT NULL::timestamp with time zone, _quoted_fare numeric DEFAULT 0, _estimated_cost numeric DEFAULT 0, _status public.booking_status DEFAULT 'inquiry'::public.booking_status, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid;
  v_no text;
  v_seq bigint;
  v_year text := to_char(coalesce(_booking_date, current_date), 'YYYY');
  v_airline text;
  v_currency char(3);
begin
  if not public.has_permission(auth.uid(), _org, 'ticket.create') then
    raise exception 'permission denied: ticket.create';
  end if;
  if _status not in ('inquiry','held','confirmed') then
    raise exception 'a new booking must start as inquiry, held or confirmed';
  end if;
  if not exists (select 1 from public.clients where id = _client_id and organization_id = _org) then
    raise exception 'client does not belong to this organization';
  end if;
  if _passenger_id is not null and not exists (
      select 1 from public.passengers where id = _passenger_id and organization_id = _org) then
    raise exception 'passenger does not belong to this organization';
  end if;
  if _airline_id is not null then
    select name into v_airline from public.airlines where id = _airline_id and organization_id = _org;
    if v_airline is null then
      raise exception 'airline does not belong to this organization';
    end if;
  end if;
  select base_currency into v_currency from public.organizations where id = _org;

  v_seq := public.next_document_number(_org, 'booking', v_year);
  v_no := 'TM-BKG-' || v_year || '-' || lpad(v_seq::text, 6, '0');

  insert into public.bookings (
    organization_id, booking_no, client_id, passenger_id, airline_id, airline_name, pnr, gds,
    cabin_class, trip_type, origin, destination, pax, booking_date, departure_date, return_date,
    hold_deadline, quoted_fare, estimated_cost, currency, status, remarks, created_by, updated_by)
  values (
    _org, v_no, _client_id, _passenger_id, _airline_id, v_airline, nullif(upper(trim(_pnr)), ''),
    nullif(trim(_gds), ''), _cabin_class, _trip_type,
    nullif(upper(trim(_origin)), ''), nullif(upper(trim(_destination)), ''),
    greatest(coalesce(_pax, 1), 1), coalesce(_booking_date, current_date),
    _departure_date, _return_date, _hold_deadline,
    coalesce(_quoted_fare, 0), coalesce(_estimated_cost, 0),
    coalesce(v_currency, 'BDT'), _status, nullif(trim(_remarks), ''), auth.uid(), auth.uid())
  returning id into v_id;

  insert into public.booking_transactions (organization_id, booking_id, txn_type, txn_date, to_status, notes, created_by)
  values (_org, v_id, 'create', coalesce(_booking_date, current_date), _status, _remarks, auth.uid());

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'booking.create', 'bookings', v_id,
          jsonb_build_object('booking_no', v_no, 'status', _status));

  return v_id;
end;
$$;


--
-- Name: create_booking_with_hotel(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamp with time zone, numeric, numeric, public.booking_status, text, text, date, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_booking_with_hotel(_org uuid, _client_id uuid, _passenger_id uuid DEFAULT NULL::uuid, _airline_id uuid DEFAULT NULL::uuid, _pnr text DEFAULT NULL::text, _gds text DEFAULT NULL::text, _cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class, _trip_type public.trip_type DEFAULT 'oneway'::public.trip_type, _origin text DEFAULT NULL::text, _destination text DEFAULT NULL::text, _pax integer DEFAULT 1, _booking_date date DEFAULT CURRENT_DATE, _departure_date date DEFAULT NULL::date, _return_date date DEFAULT NULL::date, _hold_deadline timestamp with time zone DEFAULT NULL::timestamp with time zone, _quoted_fare numeric DEFAULT 0, _estimated_cost numeric DEFAULT 0, _status public.booking_status DEFAULT 'inquiry'::public.booking_status, _remarks text DEFAULT NULL::text, _hotel_name text DEFAULT NULL::text, _hotel_check_in date DEFAULT NULL::date, _hotel_check_out date DEFAULT NULL::date) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_booking_id uuid;
BEGIN
  v_booking_id := public.create_booking(
    _org => _org,
    _client_id => _client_id,
    _passenger_id => _passenger_id,
    _airline_id => _airline_id,
    _pnr => _pnr,
    _gds => _gds,
    _cabin_class => _cabin_class,
    _trip_type => _trip_type,
    _origin => _origin,
    _destination => _destination,
    _pax => _pax,
    _booking_date => _booking_date,
    _departure_date => _departure_date,
    _return_date => _return_date,
    _hold_deadline => _hold_deadline,
    _quoted_fare => _quoted_fare,
    _estimated_cost => _estimated_cost,
    _status => _status,
    _remarks => _remarks
  );

  IF nullif(trim(_hotel_name), '') IS NOT NULL
     OR _hotel_check_in IS NOT NULL
     OR _hotel_check_out IS NOT NULL THEN
    UPDATE public.bookings
       SET hotel_name = nullif(trim(_hotel_name), ''),
           hotel_check_in = _hotel_check_in,
           hotel_check_out = _hotel_check_out
     WHERE id = v_booking_id
       AND organization_id = _org;

    INSERT INTO public.audit_logs (
      organization_id, user_id, action, entity_type, entity_id, new_data
    ) VALUES (
      _org, auth.uid(), 'booking.hotel_details_added', 'bookings', v_booking_id,
      jsonb_build_object(
        'hotel_name', nullif(trim(_hotel_name), ''),
        'hotel_check_in', _hotel_check_in,
        'hotel_check_out', _hotel_check_out
      )
    );
  END IF;

  RETURN v_booking_id;
END;
$$;


--
-- Name: create_client(uuid, text, public.client_type, text, text, text, text, text, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_client(_org uuid, _name text, _type public.client_type DEFAULT 'individual'::public.client_type, _phone text DEFAULT NULL::text, _email text DEFAULT NULL::text, _company text DEFAULT NULL::text, _address text DEFAULT NULL::text, _country text DEFAULT NULL::text, _opening_balance numeric DEFAULT 0, _credit_limit numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid;
  v_code text;
  v_ar uuid;
  v_obe uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'client.create') then
    raise exception 'permission denied: client.create';
  end if;

  v_code := 'CL-' || lpad(public.next_document_number(_org, 'client')::text, 4, '0');

  insert into public.clients (organization_id, client_code, type, name, company, phone, email,
    address, country, opening_balance, credit_limit, notes, created_by)
  values (_org, v_code, coalesce(_type,'individual'), _name, _company, _phone, _email,
    _address, _country, coalesce(_opening_balance,0), coalesce(_credit_limit,0), _notes, auth.uid())
  returning id into v_id;

  if coalesce(_opening_balance,0) > 0 then
    select id into v_ar from public.accounts where organization_id = _org and code = '1400';
    select id into v_obe from public.accounts where organization_id = _org and code = '3900';
    if v_ar is not null and v_obe is not null
       and public.has_permission(auth.uid(), _org, 'accounting.post') then
      perform public.post_journal(_org, current_date, 'client_opening_balance', v_id,
        'Opening balance for ' || _name,
        jsonb_build_array(
          jsonb_build_object('account_id', v_ar, 'debit', _opening_balance, 'credit', 0,
                             'party_type','client','party_id', v_id),
          jsonb_build_object('account_id', v_obe, 'debit', 0, 'credit', _opening_balance)
        ));
    end if;
  end if;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'client.create', 'clients', v_id,
          jsonb_build_object('name', _name, 'client_code', v_code));

  return v_id;
end;
$$;


--
-- Name: create_client_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_client_payment(_org uuid, _client_id uuid, _amount numeric, _financial_account_id uuid, _allocations jsonb DEFAULT '[]'::jsonb, _received_at date DEFAULT CURRENT_DATE, _method public.payment_method DEFAULT 'cash'::public.payment_method, _reference text DEFAULT NULL::text, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid; v_no text; v_alloc_total numeric(18,2) := 0; al jsonb;
  inv public.invoices; v_paid numeric(18,2); v_amt numeric(18,2);
  v_gl uuid; v_entry uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'payment.create') then
    raise exception 'permission denied: payment.create';
  end if;
  if coalesce(_amount,0) <= 0 then raise exception 'payment amount must be greater than zero'; end if;
  if not exists (select 1 from public.clients where id = _client_id and organization_id = _org) then
    raise exception 'client not found in organization';
  end if;
  select a.account_id into v_gl from public.financial_accounts a
   where a.id = _financial_account_id and a.organization_id = _org and a.is_active;
  if v_gl is null then raise exception 'financial account not found'; end if;

  v_no := 'TM-RCPT-' || to_char(coalesce(_received_at, current_date), 'YYYY') || '-' ||
          lpad(public.next_document_number(_org, 'client_payment', to_char(coalesce(_received_at, current_date), 'YYYY'))::text, 6, '0');

  insert into public.client_payments (organization_id, client_id, payment_no, amount, received_at,
    financial_account_id, method, reference, notes, created_by)
  values (_org, _client_id, v_no, _amount, coalesce(_received_at, current_date), _financial_account_id,
    coalesce(_method,'cash'), _reference, _notes, auth.uid())
  returning id into v_id;

  for al in select * from jsonb_array_elements(coalesce(_allocations, '[]'::jsonb))
  loop
    v_amt := round((al->>'amount')::numeric, 2);
    if v_amt <= 0 then raise exception 'allocation amount must be greater than zero'; end if;
    select * into inv from public.invoices
     where id = (al->>'invoice_id')::uuid and organization_id = _org and client_id = _client_id
     for update;
    if inv.id is null then raise exception 'invoice not found for this client'; end if;
    if inv.status <> 'posted' then raise exception 'only posted invoices can be settled'; end if;

    select coalesce(sum(pa.amount),0) into v_paid
    from public.payment_allocations pa
    join public.client_payments cp on cp.id = pa.payment_id and cp.status = 'posted'
    where pa.invoice_id = inv.id;

    if v_paid + v_amt > inv.grand_total then
      raise exception 'allocation exceeds outstanding balance of invoice %', inv.invoice_no;
    end if;

    insert into public.payment_allocations (organization_id, payment_id, invoice_id, amount)
    values (_org, v_id, inv.id, v_amt);
    v_alloc_total := v_alloc_total + v_amt;
    perform public.recompute_invoice_payment_status(inv.id);
  end loop;

  if v_alloc_total > _amount then raise exception 'allocations exceed the payment amount'; end if;

  -- Dr cash/bank / Cr Accounts Receivable (allocated) / Cr Customer Advances (unallocated)
  v_entry := public.post_journal(_org, coalesce(_received_at, current_date), 'client_payment', v_id,
    'Client receipt ' || v_no,
    (select jsonb_agg(l) from (
       select jsonb_build_object('account_id', v_gl, 'debit', _amount, 'credit', 0) as l
       union all
       select jsonb_build_object('account_id', public.account_id_by_code(_org,'1400'),
                'debit', 0, 'credit', v_alloc_total,
                'party_type','client','party_id', _client_id)
       where v_alloc_total > 0
       union all
       select jsonb_build_object('account_id', public.account_id_by_code(_org,'2300'),
                'debit', 0, 'credit', _amount - v_alloc_total,
                'party_type','client','party_id', _client_id)
       where _amount - v_alloc_total > 0
     ) s));

  update public.client_payments set journal_entry_id = v_entry, updated_at = now() where id = v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'client_payment.create', 'client_payments', v_id,
          jsonb_build_object('payment_no', v_no, 'amount', _amount, 'allocated', v_alloc_total));
  return v_id;
end;
$$;


--
-- Name: create_financial_account(uuid, text, public.financial_account_kind, uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_financial_account(_org uuid, _name text, _kind public.financial_account_kind, _account_id uuid, _bank_name text DEFAULT NULL::text, _account_no text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_type account_type;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  if coalesce(trim(_name),'') = '' then raise exception 'account name is required'; end if;
  select type into v_type from public.accounts
   where id = _account_id and organization_id = _org and is_active;
  if v_type is null then raise exception 'ledger account not found in organization'; end if;
  if v_type <> 'asset' then raise exception 'cash, bank and mobile accounts must map to an asset account'; end if;

  insert into public.financial_accounts (organization_id, name, kind, account_id, bank_name, account_no)
  values (_org, trim(_name), _kind, _account_id, nullif(trim(_bank_name),''), nullif(trim(_account_no),''))
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'financial_account.create', 'financial_accounts', v_id,
          jsonb_build_object('name', trim(_name), 'kind', _kind, 'account_id', _account_id));
  return v_id;
end;
$$;


--
-- Name: create_invoice(uuid, uuid, jsonb, date, date, text, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_invoice(_org uuid, _client_id uuid, _items jsonb, _invoice_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text, _discount numeric DEFAULT 0, _tax numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_no text; v_sub numeric(18,2) := 0; it jsonb; v_total numeric(18,2);
        v_fy text;
begin
  if not public.has_permission(auth.uid(), _org, 'invoice.create') then
    raise exception 'permission denied: invoice.create';
  end if;
  if not exists (select 1 from public.clients where id = _client_id and organization_id = _org) then
    raise exception 'client not found in organization';
  end if;
  if _items is null or jsonb_array_length(_items) = 0 then
    raise exception 'invoice needs at least one line';
  end if;

  v_fy := to_char(coalesce(_invoice_date, current_date), 'YYYY');
  v_no := 'TM-INV-' || v_fy || '-' ||
          lpad(public.next_document_number(_org, 'invoice', v_fy)::text, 6, '0');

  insert into public.invoices (organization_id, client_id, invoice_no, invoice_date, due_date,
    reference, discount, tax, notes, created_by)
  values (_org, _client_id, v_no, coalesce(_invoice_date, current_date), _due_date, _reference,
    coalesce(_discount,0), coalesce(_tax,0), _notes, auth.uid())
  returning id into v_id;

  for it in select * from jsonb_array_elements(_items)
  loop
    v_total := round(coalesce((it->>'qty')::numeric, 1) * coalesce((it->>'unit_price')::numeric, 0), 2);
    insert into public.invoice_items (organization_id, invoice_id, item_type, ref_table, ref_id,
      description, qty, unit_price, total)
    values (_org, v_id,
      coalesce((it->>'item_type')::public.bill_item_type, 'other'),
      nullif(it->>'ref_table',''), nullif(it->>'ref_id','')::uuid,
      coalesce(it->>'description', 'Sale'),
      coalesce((it->>'qty')::numeric, 1), coalesce((it->>'unit_price')::numeric, 0), v_total);
    v_sub := v_sub + v_total;
  end loop;

  update public.invoices
     set subtotal = v_sub,
         grand_total = greatest(v_sub - coalesce(_discount,0) + coalesce(_tax,0), 0)
   where id = v_id;

  update public.tickets t set invoice_id = v_id, updated_at = now()
   from public.invoice_items i
  where i.invoice_id = v_id and i.ref_table = 'tickets' and i.ref_id = t.id
    and t.organization_id = _org;

  update public.visa_applications v set invoice_id = v_id, updated_at = now()
   from public.invoice_items i
  where i.invoice_id = v_id and i.ref_table = 'visa_applications' and i.ref_id = v.id
    and v.organization_id = _org;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'invoice.create', 'invoices', v_id,
          jsonb_build_object('invoice_no', v_no, 'subtotal', v_sub));
  return v_id;
end;
$$;


--
-- Name: create_invoice_from_sales(uuid, uuid, uuid[], uuid[], uuid[], date, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_invoice_from_sales(_org uuid, _client_id uuid, _ticket_ids uuid[] DEFAULT '{}'::uuid[], _visa_ids uuid[] DEFAULT '{}'::uuid[], _package_ids uuid[] DEFAULT '{}'::uuid[], _invoice_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_items jsonb := '[]'::jsonb; v_add jsonb; v_inv uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'invoice.create') then
    raise exception 'permission denied: invoice.create';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'item_type','ticket','ref_table','tickets','ref_id', t.id,
           'description', 'Ticket ' || t.ticket_no || coalesce(' / ' || t.pnr, '') ||
                          coalesce(' ' || t.origin || '-' || t.destination, ''),
           'qty', 1, 'unit_price', t.selling_price)), '[]'::jsonb) into v_add
  from public.tickets t
  where t.organization_id = _org and t.client_id = _client_id and t.id = any(_ticket_ids)
    and t.invoice_id is null and t.status not in ('void','cancelled');
  v_items := v_items || v_add;

  select coalesce(jsonb_agg(jsonb_build_object(
           'item_type','visa','ref_table','visa_applications','ref_id', v.id,
           'description', 'Visa ' || v.application_no || ' ' || v.country,
           'qty', 1, 'unit_price', v.selling_price)), '[]'::jsonb) into v_add
  from public.visa_applications v
  where v.organization_id = _org and v.client_id = _client_id and v.id = any(_visa_ids)
    and v.invoice_id is null and v.status <> 'cancelled';
  v_items := v_items || v_add;

  select coalesce(jsonb_agg(jsonb_build_object(
           'item_type','package','ref_table','packages','ref_id', p.id,
           'description', 'Package ' || p.booking_no || ' ' || p.title,
           'qty', 1, 'unit_price', p.selling_price)), '[]'::jsonb) into v_add
  from public.packages p
  where p.organization_id = _org and p.client_id = _client_id and p.id = any(_package_ids)
    and p.invoice_id is null and p.status <> 'cancelled';
  v_items := v_items || v_add;

  if jsonb_array_length(v_items) = 0 then
    raise exception 'nothing selected that can still be invoiced';
  end if;

  v_inv := public.create_invoice(_org, _client_id, v_items, _invoice_date, _due_date, _reference, 0, 0, null);

  update public.packages p set invoice_id = v_inv, updated_at = now()
   from public.invoice_items i
  where i.invoice_id = v_inv and i.ref_table = 'packages' and i.ref_id = p.id
    and p.organization_id = _org;

  return v_inv;
end;
$$;


--
-- Name: create_manual_journal(uuid, date, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_manual_journal(_org uuid, _entry_date date, _memo text, _lines jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_line jsonb;
  v_acc uuid;
  v_debit numeric(18,2);
  v_credit numeric(18,2);
  v_entry uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;
  if _entry_date is null then
    raise exception 'entry date is required';
  end if;

  for v_line in select value from jsonb_array_elements(coalesce(_lines, '[]'::jsonb)) loop
    v_acc := nullif(v_line->>'account_id','')::uuid;
    v_debit := round(coalesce((v_line->>'debit')::numeric, 0), 2);
    v_credit := round(coalesce((v_line->>'credit')::numeric, 0), 2);

    if v_acc is null then
      raise exception 'every line needs an account';
    end if;
    if not exists (select 1 from public.accounts where id = v_acc and organization_id = _org and is_active) then
      raise exception 'account does not belong to this organization or is inactive';
    end if;
    if v_debit < 0 or v_credit < 0 then
      raise exception 'amounts must not be negative';
    end if;
    if v_debit > 0 and v_credit > 0 then
      raise exception 'a line may be either debit or credit, not both';
    end if;
    if v_debit = 0 and v_credit = 0 then
      raise exception 'a line must have an amount';
    end if;
  end loop;

  v_entry := public.post_journal(_org, _entry_date, 'manual', null, nullif(_memo,''), _lines);

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'journal.manual_post', 'journal_entries', v_entry,
          jsonb_build_object('entry_date', _entry_date, 'memo', _memo, 'lines', _lines));

  return v_entry;
end;
$$;


--
-- Name: create_organization(text, text, character, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_organization(_name text, _full_name text DEFAULT NULL::text, _base_currency character DEFAULT 'BDT'::bpchar, _country text DEFAULT 'Bangladesh'::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_org uuid;
  v_owner uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  insert into public.profiles (id, full_name, email)
  values (v_uid, _full_name, nullif(auth.session() ->> 'email', ''))
  on conflict (id) do update set full_name = coalesce(excluded.full_name, public.profiles.full_name), updated_at = now();

  insert into public.organizations (name, base_currency, country, created_by, status)
  values (_name, coalesce(_base_currency,'BDT'), _country, v_uid, 'trial')
  returning id into v_org;

  insert into public.branches (organization_id, name, code)
  values (v_org, 'Head Office', 'HO');

  perform public.seed_org_defaults(v_org);

  select id into v_owner from public.roles where organization_id = v_org and slug = 'owner';

  insert into public.org_members (organization_id, user_id, role_id, is_active)
  values (v_org, v_uid, v_owner, true);

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (v_org, v_uid, 'organization.create', 'organizations', v_org, jsonb_build_object('name', _name));

  return v_org;
end;
$$;


--
-- Name: create_package(uuid, uuid, text, uuid, uuid, text, text, integer, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.package_status, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_package(_org uuid, _client_id uuid, _title text, _passenger_id uuid DEFAULT NULL::uuid, _supplier_id uuid DEFAULT NULL::uuid, _destination text DEFAULT NULL::text, _package_type text DEFAULT NULL::text, _pax integer DEFAULT 1, _start_date date DEFAULT NULL::date, _end_date date DEFAULT NULL::date, _booking_date date DEFAULT CURRENT_DATE, _hotel_cost numeric DEFAULT 0, _transport_cost numeric DEFAULT 0, _other_cost numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _service_charge numeric DEFAULT 0, _discount numeric DEFAULT 0, _direct_expense numeric DEFAULT 0, _selling_price numeric DEFAULT 0, _status public.package_status DEFAULT 'draft'::public.package_status, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_no text;
begin
  if not public.has_permission(auth.uid(), _org, 'package.create') then
    raise exception 'permission denied: package.create';
  end if;
  if coalesce(trim(_title),'') = '' then raise exception 'package title is required'; end if;
  if _status not in ('draft','confirmed') then raise exception 'a new booking starts as draft or confirmed'; end if;
  if not exists (select 1 from public.clients where id = _client_id and organization_id = _org) then
    raise exception 'client not found in organization';
  end if;
  if _passenger_id is not null and not exists (
      select 1 from public.passengers where id = _passenger_id and organization_id = _org) then
    raise exception 'traveller not found in organization';
  end if;
  if _supplier_id is not null and not exists (
      select 1 from public.suppliers where id = _supplier_id and organization_id = _org) then
    raise exception 'supplier not found in organization';
  end if;

  v_no := 'TM-PKG-' || to_char(coalesce(_booking_date, current_date), 'YYYY') || '-' ||
          lpad(public.next_document_number(_org, 'package', to_char(coalesce(_booking_date, current_date), 'YYYY'))::text, 6, '0');

  insert into public.packages (organization_id, booking_no, client_id, passenger_id, supplier_id,
    title, destination, package_type, pax, start_date, end_date, booking_date,
    hotel_cost, transport_cost, other_cost, supplier_fee, service_charge, discount,
    direct_expense, selling_price, status, remarks, created_by)
  values (_org, v_no, _client_id, _passenger_id, _supplier_id,
    _title, _destination, _package_type, greatest(coalesce(_pax,1),1), _start_date, _end_date,
    coalesce(_booking_date, current_date),
    coalesce(_hotel_cost,0), coalesce(_transport_cost,0), coalesce(_other_cost,0),
    coalesce(_supplier_fee,0), coalesce(_service_charge,0), coalesce(_discount,0),
    coalesce(_direct_expense,0), coalesce(_selling_price,0), _status, _remarks, auth.uid())
  returning id into v_id;

  insert into public.package_transactions (organization_id, package_id, txn_type, txn_date,
    from_status, to_status, notes, created_by)
  values (_org, v_id, (case when _status = 'confirmed' then 'confirm' else 'create' end)::public.package_txn_type,
    coalesce(_booking_date, current_date), null, _status, _remarks, auth.uid());

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'package.create', 'packages', v_id,
          jsonb_build_object('booking_no', v_no, 'selling_price', coalesce(_selling_price,0)));
  return v_id;
end;
$$;


--
-- Name: create_role(uuid, text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_role(_org uuid, _name text, _description text DEFAULT NULL::text, _copy_from uuid DEFAULT NULL::uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare _id uuid; _slug text;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage roles';
  end if;
  if coalesce(btrim(_name),'') = '' then raise exception 'Role name is required'; end if;
  _slug := regexp_replace(lower(btrim(_name)), '[^a-z0-9]+', '-', 'g');
  insert into roles (organization_id, name, slug, description, is_system)
  values (_org, btrim(_name), _slug, _description, false)
  returning id into _id;
  if _copy_from is not null then
    insert into role_permissions (role_id, permission_code)
    select _id, rp.permission_code from role_permissions rp
    join roles r on r.id = rp.role_id
    where rp.role_id = _copy_from and r.organization_id = _org;
  end if;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'role.create', 'roles', _id, jsonb_build_object('name', btrim(_name)));
  return _id;
end $$;


--
-- Name: create_supplier(uuid, text, public.supplier_type, text, text, text, text, text, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier(_org uuid, _name text, _type public.supplier_type DEFAULT 'other'::public.supplier_type, _contact_person text DEFAULT NULL::text, _phone text DEFAULT NULL::text, _email text DEFAULT NULL::text, _address text DEFAULT NULL::text, _country text DEFAULT NULL::text, _opening_balance numeric DEFAULT 0, _credit_limit numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_code text;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  v_code := 'SP-' || lpad(public.next_document_number(_org, 'supplier')::text, 4, '0');

  insert into public.suppliers (organization_id, supplier_code, type, name, contact_person, phone,
    email, address, country, opening_balance, credit_limit, notes, created_by)
  values (_org, v_code, _type, _name, _contact_person, _phone, _email, _address, _country,
    coalesce(_opening_balance,0), coalesce(_credit_limit,0), _notes, auth.uid())
  returning id into v_id;

  if coalesce(_opening_balance,0) > 0
     and public.has_permission(auth.uid(), _org, 'accounting.post') then
    perform public.post_journal(_org, current_date, 'supplier_opening_balance', v_id,
      'Opening payable for ' || _name,
      jsonb_build_array(
        jsonb_build_object('account_id', public.account_id_by_code(_org,'3900'), 'debit', _opening_balance, 'credit', 0),
        jsonb_build_object('account_id', public.account_id_by_code(_org,'2100'), 'debit', 0, 'credit', _opening_balance,
                           'party_type','supplier','party_id', v_id)
      ));
  end if;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'supplier.create', 'suppliers', v_id,
          jsonb_build_object('name', _name, 'code', v_code, 'type', _type));
  return v_id;
end;
$$;


--
-- Name: create_supplier_bill(uuid, uuid, jsonb, date, date, text, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier_bill(_org uuid, _supplier_id uuid, _items jsonb, _bill_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text, _discount numeric DEFAULT 0, _tax numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_no text; v_sub numeric(18,2) := 0; it jsonb; v_total numeric(18,2);
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  if not exists (select 1 from public.suppliers where id = _supplier_id and organization_id = _org) then
    raise exception 'supplier not found in organization';
  end if;
  if _items is null or jsonb_array_length(_items) = 0 then
    raise exception 'bill needs at least one line';
  end if;

  v_no := 'TM-BILL-' || to_char(coalesce(_bill_date, current_date), 'YYYY') || '-' ||
          lpad(public.next_document_number(_org, 'supplier_bill', to_char(coalesce(_bill_date, current_date), 'YYYY'))::text, 6, '0');

  insert into public.supplier_bills (organization_id, supplier_id, bill_no, bill_date, due_date,
    reference, discount, tax, notes, created_by)
  values (_org, _supplier_id, v_no, coalesce(_bill_date, current_date), _due_date, _reference,
    coalesce(_discount,0), coalesce(_tax,0), _notes, auth.uid())
  returning id into v_id;

  for it in select * from jsonb_array_elements(_items)
  loop
    v_total := round(coalesce((it->>'qty')::numeric, 1) * coalesce((it->>'unit_cost')::numeric, 0), 2);
    insert into public.supplier_bill_items (organization_id, bill_id, item_type, ref_table, ref_id,
      description, qty, unit_cost, total)
    values (_org, v_id,
      coalesce((it->>'item_type')::public.bill_item_type, 'other'),
      nullif(it->>'ref_table',''), nullif(it->>'ref_id','')::uuid,
      coalesce(it->>'description', 'Cost'),
      coalesce((it->>'qty')::numeric, 1), coalesce((it->>'unit_cost')::numeric, 0), v_total);
    v_sub := v_sub + v_total;
  end loop;

  update public.supplier_bills
     set subtotal = v_sub,
         grand_total = greatest(v_sub - coalesce(_discount,0) + coalesce(_tax,0), 0)
   where id = v_id;

  -- link billed tickets back to this bill and supplier
  update public.tickets t
     set supplier_bill_id = v_id, supplier_id = _supplier_id, updated_at = now()
   from public.supplier_bill_items i
  where i.bill_id = v_id and i.ref_table = 'tickets' and i.ref_id = t.id
    and t.organization_id = _org;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'supplier_bill.create', 'supplier_bills', v_id,
          jsonb_build_object('bill_no', v_no, 'subtotal', v_sub));
  return v_id;
end;
$$;


--
-- Name: create_supplier_bill_from_packages(uuid, uuid, uuid[], date, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier_bill_from_packages(_org uuid, _supplier_id uuid, _package_ids uuid[], _bill_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_items jsonb; v_bill uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  select jsonb_agg(jsonb_build_object(
           'item_type','package','ref_table','packages','ref_id', p.id,
           'description', 'Package ' || p.booking_no || ' ' || p.title,
           'qty', 1, 'unit_cost', p.supplier_cost))
    into v_items
  from public.packages p
  where p.organization_id = _org and p.id = any(_package_ids)
    and p.supplier_bill_id is null and p.status <> 'cancelled' and p.supplier_cost > 0;
  if v_items is null then raise exception 'no unbilled package bookings selected'; end if;

  v_bill := public.create_supplier_bill(_org, _supplier_id, v_items, _bill_date, _due_date, _reference, 0, 0, null);

  update public.packages p
     set supplier_bill_id = v_bill, supplier_id = coalesce(p.supplier_id, _supplier_id), updated_at = now()
   from public.supplier_bill_items i
  where i.bill_id = v_bill and i.ref_table = 'packages' and i.ref_id = p.id
    and p.organization_id = _org;
  return v_bill;
end;
$$;


--
-- Name: create_supplier_bill_from_tickets(uuid, uuid, uuid[], date, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier_bill_from_tickets(_org uuid, _supplier_id uuid, _ticket_ids uuid[], _bill_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_items jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  select jsonb_agg(jsonb_build_object(
           'item_type','ticket','ref_table','tickets','ref_id', t.id,
           'description', 'Ticket ' || t.ticket_no || coalesce(' / ' || t.pnr, '') ||
                          coalesce(' ' || t.origin || '-' || t.destination, ''),
           'qty', 1, 'unit_cost', t.supplier_cost))
    into v_items
  from public.tickets t
  where t.organization_id = _org
    and t.id = any(_ticket_ids)
    and t.supplier_bill_id is null
    and t.status not in ('void','cancelled');

  if v_items is null then
    raise exception 'no unbilled tickets selected';
  end if;

  return public.create_supplier_bill(_org, _supplier_id, v_items, _bill_date, _due_date, _reference, 0, 0, null);
end;
$$;


--
-- Name: create_supplier_bill_from_visas(uuid, uuid, uuid[], date, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier_bill_from_visas(_org uuid, _supplier_id uuid, _visa_ids uuid[], _bill_date date DEFAULT CURRENT_DATE, _due_date date DEFAULT NULL::date, _reference text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_items jsonb; v_bill uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  select jsonb_agg(jsonb_build_object(
           'item_type','visa','ref_table','visa_applications','ref_id', v.id,
           'description', 'Visa ' || v.application_no || ' ' || v.country ||
                          coalesce(' / ' || v.visa_type, ''),
           'qty', 1, 'unit_cost', v.supplier_cost))
    into v_items
  from public.visa_applications v
  where v.organization_id = _org
    and v.id = any(_visa_ids)
    and v.supplier_bill_id is null
    and v.status <> 'cancelled'
    and v.supplier_cost > 0;

  if v_items is null then raise exception 'no unbilled visa applications selected'; end if;

  v_bill := public.create_supplier_bill(_org, _supplier_id, v_items, _bill_date, _due_date, _reference, 0, 0, null);

  update public.visa_applications v
     set supplier_bill_id = v_bill,
         supplier_id = coalesce(v.supplier_id, _supplier_id),
         updated_at = now()
   from public.supplier_bill_items i
  where i.bill_id = v_bill and i.ref_table = 'visa_applications' and i.ref_id = v.id
    and v.organization_id = _org;

  return v_bill;
end;
$$;


--
-- Name: create_supplier_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_supplier_payment(_org uuid, _supplier_id uuid, _amount numeric, _financial_account_id uuid, _allocations jsonb DEFAULT '[]'::jsonb, _paid_at date DEFAULT CURRENT_DATE, _method public.payment_method DEFAULT 'cash'::public.payment_method, _reference text DEFAULT NULL::text, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid; v_no text; v_alloc_total numeric(18,2) := 0; al jsonb;
  v_bill public.supplier_bills; v_paid numeric(18,2); v_amt numeric(18,2);
  v_gl uuid; v_entry uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier_payment.create') then
    raise exception 'permission denied: supplier_payment.create';
  end if;
  if coalesce(_amount,0) <= 0 then raise exception 'payment amount must be greater than zero'; end if;
  if not exists (select 1 from public.suppliers where id = _supplier_id and organization_id = _org) then
    raise exception 'supplier not found in organization';
  end if;
  select a.account_id into v_gl from public.financial_accounts a
   where a.id = _financial_account_id and a.organization_id = _org and a.is_active;
  if v_gl is null then raise exception 'financial account not found'; end if;

  v_no := 'TM-SPAY-' || to_char(coalesce(_paid_at, current_date), 'YYYY') || '-' ||
          lpad(public.next_document_number(_org, 'supplier_payment', to_char(coalesce(_paid_at, current_date), 'YYYY'))::text, 6, '0');

  insert into public.supplier_payments (organization_id, supplier_id, payment_no, amount, paid_at,
    financial_account_id, method, reference, notes, created_by)
  values (_org, _supplier_id, v_no, _amount, coalesce(_paid_at, current_date), _financial_account_id,
    coalesce(_method,'cash'), _reference, _notes, auth.uid())
  returning id into v_id;

  for al in select * from jsonb_array_elements(coalesce(_allocations, '[]'::jsonb))
  loop
    v_amt := round((al->>'amount')::numeric, 2);
    if v_amt <= 0 then raise exception 'allocation amount must be greater than zero'; end if;

    select * into v_bill from public.supplier_bills
     where id = (al->>'bill_id')::uuid and organization_id = _org and supplier_id = _supplier_id
     for update;
    if v_bill.id is null then raise exception 'bill not found for this supplier'; end if;
    if v_bill.status <> 'posted' then raise exception 'only posted bills can be paid'; end if;

    select coalesce(sum(spa.amount),0) into v_paid
    from public.supplier_payment_allocations spa
    join public.supplier_payments sp on sp.id = spa.payment_id and sp.status = 'posted'
    where spa.bill_id = v_bill.id;

    if v_paid + v_amt > v_bill.grand_total then
      raise exception 'allocation exceeds outstanding balance of bill %', v_bill.bill_no;
    end if;

    insert into public.supplier_payment_allocations (organization_id, payment_id, bill_id, amount)
    values (_org, v_id, v_bill.id, v_amt);
    v_alloc_total := v_alloc_total + v_amt;
    perform public.recompute_bill_payment_status(v_bill.id);
  end loop;

  if v_alloc_total > _amount then
    raise exception 'allocations exceed the payment amount';
  end if;

  -- Dr Accounts Payable (allocated) / Dr Advance to Suppliers (unallocated) / Cr cash-bank GL
  v_entry := public.post_journal(_org, coalesce(_paid_at, current_date), 'supplier_payment', v_id,
    'Supplier payment ' || v_no,
    (select jsonb_agg(l) from (
       select jsonb_build_object('account_id', public.account_id_by_code(_org,'2100'),
                'debit', v_alloc_total, 'credit', 0,
                'party_type','supplier','party_id', _supplier_id) as l
       where v_alloc_total > 0
       union all
       select jsonb_build_object('account_id', public.account_id_by_code(_org,'1500'),
                'debit', _amount - v_alloc_total, 'credit', 0,
                'party_type','supplier','party_id', _supplier_id)
       where _amount - v_alloc_total > 0
       union all
       select jsonb_build_object('account_id', v_gl, 'debit', 0, 'credit', _amount)
     ) s));

  update public.supplier_payments set journal_entry_id = v_entry, updated_at = now() where id = v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'supplier_payment.create', 'supplier_payments', v_id,
          jsonb_build_object('payment_no', v_no, 'amount', _amount, 'allocated', v_alloc_total));
  return v_id;
end;
$$;


--
-- Name: create_ticket(uuid, uuid, uuid, text, uuid, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_ticket(_org uuid, _client_id uuid, _passenger_id uuid DEFAULT NULL::uuid, _pnr text DEFAULT NULL::text, _airline_id uuid DEFAULT NULL::uuid, _airline_name text DEFAULT NULL::text, _airline_iata text DEFAULT NULL::text, _gds text DEFAULT NULL::text, _cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class, _origin text DEFAULT NULL::text, _destination text DEFAULT NULL::text, _trip_type public.trip_type DEFAULT 'oneway'::public.trip_type, _issue_date date DEFAULT CURRENT_DATE, _departure_date date DEFAULT NULL::date, _return_date date DEFAULT NULL::date, _supplier_base_fare numeric DEFAULT 0, _supplier_tax numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _service_charge numeric DEFAULT 0, _discount numeric DEFAULT 0, _direct_expense numeric DEFAULT 0, _selling_price numeric DEFAULT 0, _status public.ticket_status DEFAULT 'issued'::public.ticket_status, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid;
  v_no text;
  v_currency char(3);
  v_airline public.airlines;
  v_name text := _airline_name;
  v_iata text := upper(nullif(_airline_iata,''));
begin
  if not public.has_permission(auth.uid(), _org, 'ticket.create') then
    raise exception 'permission denied: ticket.create';
  end if;
  if _status not in ('booked','issued') then
    raise exception 'a new ticket must start as booked or issued';
  end if;
  if not exists (select 1 from public.clients c where c.id = _client_id and c.organization_id = _org) then
    raise exception 'client not found in this organization';
  end if;
  if _passenger_id is not null and not exists (
    select 1 from public.passengers p where p.id = _passenger_id and p.organization_id = _org
  ) then
    raise exception 'passenger not found in this organization';
  end if;

  if _airline_id is not null then
    select * into v_airline from public.airlines a
    where a.id = _airline_id and a.organization_id = _org;
    if v_airline.id is null then
      raise exception 'airline not found in this organization';
    end if;
    v_name := v_airline.name;
    v_iata := v_airline.iata_code;
  end if;

  select base_currency into v_currency from public.organizations where id = _org;
  v_no := 'TKT-' || lpad(public.next_document_number(_org, 'ticket')::text, 6, '0');

  insert into public.tickets (organization_id, ticket_no, pnr, client_id, passenger_id,
    airline_id, airline_name, airline_iata, gds, cabin_class, origin, destination, trip_type,
    issue_date, departure_date, return_date,
    supplier_base_fare, supplier_tax, supplier_fee, service_charge, discount,
    direct_expense, selling_price, currency, status, remarks, created_by)
  values (_org, v_no, _pnr, _client_id, _passenger_id,
    _airline_id, v_name, v_iata, _gds, coalesce(_cabin_class,'economy'),
    upper(nullif(btrim(coalesce(_origin,'')),'')), upper(nullif(btrim(coalesce(_destination,'')),'')),
    coalesce(_trip_type,'oneway'),
    coalesce(_issue_date, current_date), _departure_date, _return_date,
    coalesce(_supplier_base_fare,0), coalesce(_supplier_tax,0), coalesce(_supplier_fee,0),
    coalesce(_service_charge,0), coalesce(_discount,0), coalesce(_direct_expense,0),
    coalesce(_selling_price,0), coalesce(v_currency,'BDT'), coalesce(_status,'issued'),
    _remarks, auth.uid())
  returning id into v_id;

  insert into public.ticket_transactions (organization_id, ticket_id, txn_type, txn_date,
    from_status, to_status, agency_service_charge, customer_charge,
    supplier_cost_delta, profit_delta, notes, created_by)
  select _org, v_id, 'issue', coalesce(_issue_date, current_date), null, t.status,
    t.service_charge, t.selling_price, t.supplier_cost, t.profit, _remarks, auth.uid()
  from public.tickets t where t.id = v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'ticket.create', 'tickets', v_id,
          jsonb_build_object('ticket_no', v_no, 'client_id', _client_id,
                             'airline_id', _airline_id, 'selling_price', _selling_price));

  return v_id;
end;
$$;


--
-- Name: create_ticket_quick(uuid, uuid, uuid, text, text, text, text, public.trip_type, date, numeric, numeric, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_ticket_quick(_org uuid, _client_id uuid, _passenger_id uuid DEFAULT NULL::uuid, _pnr text DEFAULT NULL::text, _airline_name text DEFAULT NULL::text, _origin text DEFAULT NULL::text, _destination text DEFAULT NULL::text, _trip_type public.trip_type DEFAULT 'oneway'::public.trip_type, _departure_date date DEFAULT NULL::date, _supplier_cost numeric DEFAULT 0, _service_charge numeric DEFAULT 0, _discount numeric DEFAULT 0, _selling_price numeric DEFAULT 0, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  return public.create_ticket(
    _org := _org, _client_id := _client_id, _passenger_id := _passenger_id, _pnr := _pnr,
    _airline_name := _airline_name, _origin := _origin, _destination := _destination,
    _trip_type := coalesce(_trip_type,'oneway'), _departure_date := _departure_date,
    _supplier_base_fare := coalesce(_supplier_cost,0), _service_charge := coalesce(_service_charge,0),
    _discount := coalesce(_discount,0), _selling_price := coalesce(_selling_price,0),
    _remarks := _remarks);
end;
$$;


--
-- Name: create_visa_application(uuid, uuid, text, uuid, uuid, text, text, text, text, date, date, numeric, numeric, numeric, numeric, numeric, numeric, public.visa_status, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_visa_application(_org uuid, _client_id uuid, _country text, _passenger_id uuid DEFAULT NULL::uuid, _supplier_id uuid DEFAULT NULL::uuid, _visa_type text DEFAULT NULL::text, _entry_type text DEFAULT NULL::text, _embassy text DEFAULT NULL::text, _supplier_ref text DEFAULT NULL::text, _applied_date date DEFAULT CURRENT_DATE, _expected_date date DEFAULT NULL::date, _embassy_fee numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _service_charge numeric DEFAULT 0, _discount numeric DEFAULT 0, _direct_expense numeric DEFAULT 0, _selling_price numeric DEFAULT 0, _status public.visa_status DEFAULT 'draft'::public.visa_status, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_id uuid; v_no text; v_currency char(3);
begin
  if not public.has_permission(auth.uid(), _org, 'visa.create') then
    raise exception 'permission denied: visa.create';
  end if;
  if coalesce(btrim(_country),'') = '' then
    raise exception 'destination country is required';
  end if;
  if _status not in ('draft','submitted') then
    raise exception 'a new application must start as draft or submitted';
  end if;
  if not exists (select 1 from public.clients c where c.id = _client_id and c.organization_id = _org) then
    raise exception 'client not found in this organization';
  end if;
  if _passenger_id is not null and not exists (
    select 1 from public.passengers p where p.id = _passenger_id and p.organization_id = _org
  ) then
    raise exception 'passenger not found in this organization';
  end if;
  if _supplier_id is not null and not exists (
    select 1 from public.suppliers s where s.id = _supplier_id and s.organization_id = _org
  ) then
    raise exception 'supplier not found in this organization';
  end if;

  select base_currency into v_currency from public.organizations where id = _org;
  v_no := 'VISA-' || lpad(public.next_document_number(_org, 'visa')::text, 6, '0');

  insert into public.visa_applications (organization_id, application_no, client_id, passenger_id,
    supplier_id, country, visa_type, entry_type, embassy, supplier_ref, applied_date,
    submitted_date, expected_date, embassy_fee, supplier_fee, service_charge, discount,
    direct_expense, selling_price, currency, status, remarks, created_by)
  values (_org, v_no, _client_id, _passenger_id, _supplier_id, _country,
    nullif(btrim(_visa_type),''), nullif(btrim(_entry_type),''), nullif(btrim(_embassy),''),
    nullif(btrim(_supplier_ref),''), coalesce(_applied_date, current_date),
    case when _status = 'submitted' then coalesce(_applied_date, current_date) end,
    _expected_date, coalesce(_embassy_fee,0), coalesce(_supplier_fee,0),
    coalesce(_service_charge,0), coalesce(_discount,0), coalesce(_direct_expense,0),
    coalesce(_selling_price,0), coalesce(v_currency,'BDT'), coalesce(_status,'draft'),
    nullif(btrim(_remarks),''), auth.uid())
  returning id into v_id;

  insert into public.visa_transactions (organization_id, application_id, txn_type, txn_date,
    from_status, to_status, agency_service_charge, customer_charge, supplier_cost_delta,
    profit_delta, notes, created_by)
  select _org, v_id, case when v.status = 'submitted' then 'submit'::public.visa_txn_type
                          else 'create'::public.visa_txn_type end,
    v.applied_date, null, v.status, v.service_charge, v.selling_price, v.supplier_cost,
    v.profit, nullif(btrim(_remarks),''), auth.uid()
  from public.visa_applications v where v.id = v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'visa.create', 'visa_applications', v_id,
          jsonb_build_object('application_no', v_no, 'client_id', _client_id,
                             'country', upper(btrim(_country)), 'selling_price', coalesce(_selling_price,0)));
  return v_id;
end;
$$;


--
-- Name: current_org_ids(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.current_org_ids() RETURNS SETOF uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select organization_id from public.org_members
  where user_id = auth.uid() and is_active
$$;


--
-- Name: dashboard_charts(uuid, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dashboard_charts(_org uuid, _months integer DEFAULT 6) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_n int := least(greatest(coalesce(_months,6), 3), 24);
  v_from date := (date_trunc('month', current_date) - make_interval(months => v_n - 1))::date;
  v_profit boolean;
  v_sales jsonb; v_cash jsonb; v_mix jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'report.view') then
    raise exception 'permission denied: report.view';
  end if;
  v_profit := public.has_permission(auth.uid(), _org, 'report.view_profit');

  with months as (
    select generate_series(v_from, date_trunc('month', current_date)::date, interval '1 month')::date as m
  ),
  t as (
    select date_trunc('month', issue_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.tickets
    where organization_id = _org and issue_date >= v_from and status not in ('void','cancelled')
    group by 1
  ),
  v as (
    select date_trunc('month', applied_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.visa_applications
    where organization_id = _org and applied_date >= v_from and status <> 'cancelled'
    group by 1
  ),
  p as (
    select date_trunc('month', booking_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.packages
    where organization_id = _org and booking_date >= v_from and status <> 'cancelled'
    group by 1
  ),
  j as (
    select date_trunc('month', e.entry_date)::date m,
           sum(case when a.type = 'revenue' then l.credit - l.debit else 0 end) income,
           sum(case when a.type in ('cost_of_sales','expense') then l.debit - l.credit else 0 end) expense
    from public.journal_entry_lines l
    join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
    join public.accounts a on a.id = l.account_id
    where l.organization_id = _org and e.entry_date >= v_from
    group by 1
  )
  select jsonb_agg(jsonb_build_object(
           'month', to_char(months.m, 'YYYY-MM-01'),
           'label', to_char(months.m, 'Mon YY'),
           'ticket_sales', coalesce(t.sales,0),
           'visa_sales', coalesce(v.sales,0),
           'package_sales', coalesce(p.sales,0),
           'sales', coalesce(t.sales,0) + coalesce(v.sales,0) + coalesce(p.sales,0),
           'ticket_profit', case when v_profit then coalesce(t.profit,0) else null end,
           'visa_profit', case when v_profit then coalesce(v.profit,0) else null end,
           'package_profit', case when v_profit then coalesce(p.profit,0) else null end,
           'profit', case when v_profit then coalesce(t.profit,0) + coalesce(v.profit,0) + coalesce(p.profit,0) else null end,
           'income', coalesce(j.income,0),
           'expense', coalesce(j.expense,0),
           'net', coalesce(j.income,0) - coalesce(j.expense,0)
         ) order by months.m)
    into v_sales
  from months
  left join t on t.m = months.m
  left join v on v.m = months.m
  left join p on p.m = months.m
  left join j on j.m = months.m;

  select jsonb_agg(jsonb_build_object('name', a.name, 'code', a.code,
           'amount', s.amount) order by s.amount desc)
    into v_cash
  from (
    select l.account_id, sum(l.debit - l.credit)::numeric(18,2) amount
    from public.journal_entry_lines l
    join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
    join public.accounts a2 on a2.id = l.account_id
    where l.organization_id = _org and a2.type in ('cost_of_sales','expense')
      and e.entry_date >= v_from
    group by l.account_id
    having sum(l.debit - l.credit) > 0
  ) s join public.accounts a on a.id = s.account_id;

  select jsonb_build_object(
      'ticket', coalesce((select sum(selling_price) from public.tickets
         where organization_id = _org and issue_date >= v_from and status not in ('void','cancelled')),0),
      'visa', coalesce((select sum(selling_price) from public.visa_applications
         where organization_id = _org and applied_date >= v_from and status <> 'cancelled'),0),
      'package', coalesce((select sum(selling_price) from public.packages
         where organization_id = _org and booking_date >= v_from and status <> 'cancelled'),0))
    into v_mix;

  return jsonb_build_object(
    'from', v_from,
    'months', coalesce(v_sales, '[]'::jsonb),
    'expense_breakdown', coalesce(v_cash, '[]'::jsonb),
    'sales_mix', v_mix,
    'show_profit', v_profit);
end;
$$;


--
-- Name: dashboard_kpis(uuid, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dashboard_kpis(_org uuid, _month date DEFAULT CURRENT_DATE) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_start date := date_trunc('month', coalesce(_month, current_date))::date;
  v_end date := (date_trunc('month', coalesce(_month, current_date)) + interval '1 month')::date;
  v_prev_start date := (date_trunc('month', coalesce(_month, current_date)) - interval '1 month')::date;
  v_profit boolean;
  r jsonb := '{}'::jsonb;
  v_t_sales numeric(18,2); v_t_profit numeric(18,2);
  v_tp_sales numeric(18,2); v_tp_profit numeric(18,2);
  v_v_sales numeric(18,2); v_v_profit numeric(18,2);
  v_vp_sales numeric(18,2); v_vp_profit numeric(18,2);
  v_k_sales numeric(18,2); v_k_profit numeric(18,2);
  v_kp_sales numeric(18,2); v_kp_profit numeric(18,2);
  v_payable numeric(18,2); v_cash numeric(18,2); v_receivable numeric(18,2);
  v_pipeline int; v_expiring int; v_upcoming int;
  v_inv_open numeric(18,2); v_inv_overdue numeric(18,2); v_inv_draft int;
  v_uninvoiced int; v_pkg_live int;
  v_bk_open int; v_bk_expiring int; v_bk_value numeric(18,2);
begin
  if not public.has_permission(auth.uid(), _org, 'report.view') then
    raise exception 'permission denied: report.view';
  end if;
  v_profit := public.has_permission(auth.uid(), _org, 'report.view_profit');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_t_sales, v_t_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_start and issue_date < v_end and status not in ('void','cancelled');
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_tp_sales, v_tp_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_prev_start and issue_date < v_start and status not in ('void','cancelled');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_v_sales, v_v_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_start and applied_date < v_end and status <> 'cancelled';
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_vp_sales, v_vp_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_prev_start and applied_date < v_start and status <> 'cancelled';

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_k_sales, v_k_profit
  from public.packages where organization_id = _org
    and booking_date >= v_start and booking_date < v_end and status <> 'cancelled';
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_kp_sales, v_kp_profit
  from public.packages where organization_id = _org
    and booking_date >= v_prev_start and booking_date < v_start and status <> 'cancelled';

  select coalesce(sum(l.credit - l.debit),0) into v_payable
  from public.journal_entry_lines l
  join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
  join public.accounts a on a.id = l.account_id
  where l.organization_id = _org and a.code = '2100';

  select coalesce(sum(l.debit - l.credit),0) into v_receivable
  from public.journal_entry_lines l
  join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
  join public.accounts a on a.id = l.account_id
  where l.organization_id = _org and a.code = '1400';

  select coalesce(sum(l.debit - l.credit),0) into v_cash
  from public.journal_entry_lines l
  join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
  join public.accounts a on a.id = l.account_id
  where l.organization_id = _org and a.code in ('1100','1200','1300');

  select coalesce(sum(balance),0),
         coalesce(sum(case when due_date is not null and due_date < current_date then balance else 0 end),0)
    into v_inv_open, v_inv_overdue
  from public.v_invoice_balances where organization_id = _org and balance > 0;

  select count(*) into v_inv_draft from public.invoices
   where organization_id = _org and status = 'draft';

  select (select count(*) from public.tickets
           where organization_id = _org and invoice_id is null and status not in ('void','cancelled'))
       + (select count(*) from public.visa_applications
           where organization_id = _org and invoice_id is null and status <> 'cancelled')
       + (select count(*) from public.packages
           where organization_id = _org and invoice_id is null and status <> 'cancelled')
    into v_uninvoiced;

  select count(*) into v_pkg_live from public.packages
   where organization_id = _org and status in ('draft','confirmed','in_progress');

  select count(*), coalesce(sum(quoted_fare * pax),0) into v_bk_open, v_bk_value
  from public.bookings where organization_id = _org
    and status in ('inquiry','held','confirmed');

  select count(*) into v_bk_expiring from public.bookings
   where organization_id = _org and status in ('inquiry','held','confirmed')
     and hold_deadline is not null
     and hold_deadline <= (now() + interval '3 days');

  select count(*) into v_pipeline from public.visa_applications
   where organization_id = _org and status in ('draft','submitted','in_process');

  select count(*) into v_expiring from public.passengers
   where organization_id = _org and is_active and passport_expiry is not null
     and passport_expiry between current_date and (current_date + interval '180 days')::date;

  select count(*) into v_upcoming from public.tickets
   where organization_id = _org and status in ('booked','issued','reissued')
     and departure_date is not null
     and departure_date between current_date and (current_date + interval '14 days')::date;

  r := jsonb_build_object(
    'month_start', v_start,
    'sales', v_t_sales + v_v_sales + v_k_sales,
    'sales_prev', v_tp_sales + v_vp_sales + v_kp_sales,
    'ticket_sales', v_t_sales,
    'visa_sales', v_v_sales,
    'package_sales', v_k_sales,
    'supplier_payable', v_payable,
    'client_receivable', v_receivable,
    'cash_and_bank', v_cash,
    'invoices_outstanding', v_inv_open,
    'invoices_overdue', v_inv_overdue,
    'invoices_draft', v_inv_draft,
    'uninvoiced_sales', v_uninvoiced,
    'packages_live', v_pkg_live,
    'bookings_open', v_bk_open,
    'bookings_expiring', v_bk_expiring,
    'bookings_value', v_bk_value,
    'visa_pipeline', v_pipeline,
    'passports_expiring', v_expiring,
    'upcoming_travel', v_upcoming,
    'show_profit', v_profit
  );
  if v_profit then
    r := r || jsonb_build_object(
      'profit', v_t_profit + v_v_profit + v_k_profit,
      'profit_prev', v_tp_profit + v_vp_profit + v_kp_profit,
      'ticket_profit', v_t_profit, 'visa_profit', v_v_profit, 'package_profit', v_k_profit);
  end if;
  return r;
end;
$$;


--
-- Name: has_permission(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_permission(_user_id uuid, _org uuid, _code text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT _user_id = auth.uid()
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


--
-- Name: issue_ticket_from_booking(uuid, uuid, numeric, numeric, numeric, numeric, numeric, numeric, numeric, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.issue_ticket_from_booking(_org uuid, _booking_id uuid, _supplier_base_fare numeric, _supplier_tax numeric, _supplier_fee numeric, _service_charge numeric, _discount numeric, _direct_expense numeric, _selling_price numeric, _issue_date date DEFAULT CURRENT_DATE, _remarks text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  b public.bookings;
  v_ticket uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'ticket.create') then
    raise exception 'permission denied: ticket.create';
  end if;

  select * into b from public.bookings
   where id = _booking_id and organization_id = _org for update;
  if b.id is null then raise exception 'booking not found'; end if;
  if b.status not in ('inquiry','held','confirmed') then
    raise exception 'a % booking cannot be ticketed', b.status;
  end if;

  v_ticket := public.create_ticket(
    _org := _org,
    _client_id := b.client_id,
    _passenger_id := b.passenger_id,
    _pnr := b.pnr,
    _airline_id := b.airline_id,
    _airline_name := b.airline_name,
    _cabin_class := b.cabin_class,
    _origin := b.origin,
    _destination := b.destination,
    _trip_type := b.trip_type,
    _issue_date := coalesce(_issue_date, current_date),
    _departure_date := b.departure_date,
    _return_date := b.return_date,
    _supplier_base_fare := coalesce(_supplier_base_fare, 0),
    _supplier_tax := coalesce(_supplier_tax, 0),
    _supplier_fee := coalesce(_supplier_fee, 0),
    _service_charge := coalesce(_service_charge, 0),
    _discount := coalesce(_discount, 0),
    _direct_expense := coalesce(_direct_expense, 0),
    _selling_price := coalesce(_selling_price, 0),
    _status := 'issued',
    _remarks := coalesce(nullif(trim(_remarks), ''), b.remarks),
    _gds := b.gds
  );

  update public.tickets set booking_id = _booking_id where id = v_ticket;

  update public.bookings
     set status = 'ticketed', updated_by = auth.uid()
   where id = _booking_id;

  insert into public.booking_transactions (organization_id, booking_id, txn_type, txn_date, from_status, to_status, notes, created_by)
  values (_org, _booking_id, 'ticket', coalesce(_issue_date, current_date), b.status, 'ticketed',
          nullif(trim(_remarks), ''), auth.uid());

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'booking.ticket', 'bookings', _booking_id,
          jsonb_build_object('ticket_id', v_ticket));

  return v_ticket;
end;
$$;


--
-- Name: list_expenses(uuid, date, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_expenses(_org uuid, _from date DEFAULT NULL::date, _to date DEFAULT NULL::date) RETURNS TABLE(entry_id uuid, entry_no text, entry_date date, memo text, status public.journal_status, expense_account_id uuid, expense_account text, paid_from text, amount numeric)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.has_permission(auth.uid(), _org, 'expense.view') then
    raise exception 'permission denied: expense.view';
  end if;
  return query
  select e.id, e.entry_no, e.entry_date, e.memo, e.status,
         dl.account_id, da.code || ' · ' || da.name,
         coalesce(fa.name, ca.name), dl.debit
  from public.journal_entries e
  join public.journal_entry_lines dl on dl.entry_id = e.id and dl.debit > 0
  join public.accounts da on da.id = dl.account_id
  left join public.journal_entry_lines cl on cl.entry_id = e.id and cl.credit > 0
  left join public.accounts ca on ca.id = cl.account_id
  left join public.financial_accounts fa on fa.id = e.source_id and fa.organization_id = _org
  where e.organization_id = _org and e.source_type = 'expense'
    and (_from is null or e.entry_date >= _from) and (_to is null or e.entry_date <= _to)
  order by e.entry_date desc, e.entry_no desc;
end;
$$;


--
-- Name: mapped_account(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mapped_account(_org uuid, _key text, _fallback_code text) RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(
    (select m.account_id from public.account_mappings m
      join public.accounts a on a.id = m.account_id
      where m.organization_id = _org and m.mapping_key = _key and a.is_active),
    public.account_id_by_code(_org, _fallback_code));
$$;


--
-- Name: mapping_expected_type(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mapping_expected_type(_key text) RETURNS public.account_type
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select case _key
    when 'ar' then 'asset'::account_type
    when 'customer_advance' then 'liability'::account_type
    when 'ap' then 'liability'::account_type
    when 'supplier_advance' then 'asset'::account_type
    when 'tax' then 'liability'::account_type
    when 'revenue_ticket' then 'revenue'::account_type
    when 'revenue_visa' then 'revenue'::account_type
    when 'revenue_package' then 'revenue'::account_type
    when 'revenue_other' then 'revenue'::account_type
    when 'cos_ticket' then 'cost_of_sales'::account_type
    when 'cos_visa' then 'cost_of_sales'::account_type
    when 'cos_package' then 'cost_of_sales'::account_type
    when 'cos_other' then 'cost_of_sales'::account_type
  end;
$$;


--
-- Name: next_document_number(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.next_document_number(_org uuid, _doc_type text, _period text DEFAULT ''::text) RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v bigint;
begin
  insert into public.document_sequences (organization_id, doc_type, period, next_value)
  values (_org, _doc_type, coalesce(_period,''), 1)
  on conflict (organization_id, doc_type, period) do nothing;

  select next_value into v
  from public.document_sequences
  where organization_id = _org and doc_type = _doc_type and period = coalesce(_period,'')
  for update;

  update public.document_sequences set next_value = v + 1
  where organization_id = _org and doc_type = _doc_type and period = coalesce(_period,'');

  return v;
end;
$$;


--
-- Name: package_lifecycle_action(uuid, uuid, public.package_txn_type, date, numeric, numeric, numeric, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.package_lifecycle_action(_org uuid, _package_id uuid, _action public.package_txn_type, _txn_date date DEFAULT CURRENT_DATE, _penalty numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _agency_service_charge numeric DEFAULT 0, _customer_charge numeric DEFAULT 0, _refundable_amount numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare p public.packages; v_to public.package_status; v_perm text; v_txn uuid;
begin
  v_perm := case _action when 'cancel' then 'package.cancel'
                         when 'refund' then 'package.refund'
                         else 'package.update' end;
  if not public.has_permission(auth.uid(), _org, v_perm) then
    raise exception 'permission denied: %', v_perm;
  end if;
  select * into p from public.packages where id = _package_id and organization_id = _org for update;
  if p.id is null then raise exception 'package booking not found'; end if;

  if _action = 'confirm' then
    if p.status <> 'draft' then raise exception 'only a draft booking can be confirmed'; end if;
    v_to := 'confirmed';
  elsif _action = 'start' then
    if p.status <> 'confirmed' then raise exception 'only a confirmed booking can start'; end if;
    v_to := 'in_progress';
  elsif _action = 'complete' then
    if p.status not in ('confirmed','in_progress') then raise exception 'only a confirmed or running booking can be completed'; end if;
    v_to := 'completed';
  elsif _action = 'cancel' then
    if p.status not in ('draft','confirmed','in_progress') then raise exception 'this booking can no longer be cancelled'; end if;
    v_to := 'cancelled';
  elsif _action = 'refund' then
    if p.status <> 'cancelled' then raise exception 'only a cancelled booking can be refunded'; end if;
    v_to := 'refunded';
  else
    raise exception 'unsupported action';
  end if;

  insert into public.package_transactions (organization_id, package_id, txn_type, txn_date,
    from_status, to_status, penalty, supplier_fee, agency_service_charge, customer_charge,
    refundable_amount, supplier_cost_delta, profit_delta, notes, created_by)
  values (_org, p.id, _action, coalesce(_txn_date, current_date), p.status, v_to,
    coalesce(_penalty,0), coalesce(_supplier_fee,0), coalesce(_agency_service_charge,0),
    coalesce(_customer_charge,0), coalesce(_refundable_amount,0),
    coalesce(_penalty,0) + coalesce(_supplier_fee,0),
    coalesce(_customer_charge,0) + coalesce(_agency_service_charge,0)
      - coalesce(_penalty,0) - coalesce(_supplier_fee,0),
    _notes, auth.uid())
  returning id into v_txn;

  update public.packages
     set status = v_to,
         supplier_fee = supplier_fee + coalesce(_supplier_fee,0) + coalesce(_penalty,0),
         service_charge = service_charge + coalesce(_agency_service_charge,0),
         selling_price = case when _action in ('cancel','refund')
                              then selling_price else selling_price + coalesce(_customer_charge,0) end,
         updated_by = auth.uid(), updated_at = now()
   where id = p.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'package.' || _action::text, 'packages', p.id,
          jsonb_build_object('status', p.status), jsonb_build_object('status', v_to));
  return v_txn;
end;
$$;


--
-- Name: packages_derive(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.packages_derive() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  new.supplier_cost := coalesce(new.hotel_cost,0) + coalesce(new.transport_cost,0)
                     + coalesce(new.other_cost,0) + coalesce(new.supplier_fee,0);
  new.profit := coalesce(new.selling_price,0) - new.supplier_cost
              - coalesce(new.discount,0) - coalesce(new.direct_expense,0);
  new.destination := upper(nullif(trim(coalesce(new.destination,'')), ''));
  return new;
end;
$$;


--
-- Name: passenger_client_same_org(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.passenger_client_same_org() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if not exists (
    select 1 from public.clients c
    where c.id = new.client_id and c.organization_id = new.organization_id
  ) then
    raise exception 'client does not belong to this organization';
  end if;
  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: post_invoice(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.post_invoice(_org uuid, _invoice_id uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  inv public.invoices; v_lines jsonb := '[]'::jsonb; v_factor numeric;
  v_running numeric(18,2) := 0; v_amt numeric(18,2); r record; v_entry uuid;
  v_i int := 0; v_count int;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;
  select * into inv from public.invoices where id = _invoice_id and organization_id = _org for update;
  if inv.id is null then raise exception 'invoice not found'; end if;
  if inv.status <> 'draft' then raise exception 'only draft invoices can be posted'; end if;
  if inv.grand_total <= 0 then raise exception 'invoice total must be greater than zero'; end if;
  if inv.subtotal <= 0 then raise exception 'invoice has no priced lines'; end if;

  v_factor := inv.grand_total / inv.subtotal;
  select count(*) into v_count from (
    select 1 from public.invoice_items where invoice_id = inv.id group by item_type) s;

  v_lines := v_lines || jsonb_build_array(jsonb_build_object(
    'account_id', public.mapped_account(_org, 'ar', '1400'),
    'debit', inv.grand_total, 'credit', 0,
    'party_type','client','party_id', inv.client_id));

  for r in
    select item_type, sum(total) as amt from public.invoice_items
    where invoice_id = inv.id group by item_type order by item_type
  loop
    v_i := v_i + 1;
    if v_i = v_count then v_amt := inv.grand_total - v_running;
    else v_amt := round(r.amt * v_factor, 2); end if;
    v_running := v_running + v_amt;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account_id', case r.item_type
        when 'ticket' then public.mapped_account(_org,'revenue_ticket','4100')
        when 'visa' then public.mapped_account(_org,'revenue_visa','4200')
        when 'package' then public.mapped_account(_org,'revenue_package','4300')
        else public.mapped_account(_org,'revenue_other','4900') end,
      'debit', 0, 'credit', v_amt));
  end loop;

  v_entry := public.post_journal(_org, inv.invoice_date, 'invoice', inv.id,
    'Invoice ' || inv.invoice_no, v_lines);

  update public.invoices
     set status = 'posted', posted_at = now(), journal_entry_id = v_entry,
         updated_by = auth.uid(), updated_at = now()
   where id = inv.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'invoice.post', 'invoices', inv.id,
          jsonb_build_object('invoice_no', inv.invoice_no, 'grand_total', inv.grand_total));
  return v_entry;
end;
$$;


--
-- Name: post_journal(uuid, date, text, uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.post_journal(_org uuid, _entry_date date, _source_type text, _source_id uuid, _memo text, _lines jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_entry uuid;
  v_no text;
  v_debit numeric(18,2) := 0;
  v_credit numeric(18,2) := 0;
  v_count int := 0;
  v_line jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;

  for v_line in select value from jsonb_array_elements(_lines) loop
    v_debit := v_debit + coalesce((v_line->>'debit')::numeric, 0);
    v_credit := v_credit + coalesce((v_line->>'credit')::numeric, 0);
    v_count := v_count + 1;
  end loop;

  if v_count < 2 then
    raise exception 'journal must have at least 2 lines';
  end if;
  if v_debit <> v_credit then
    raise exception 'unbalanced journal: debit % <> credit %', v_debit, v_credit;
  end if;

  v_no := 'JE-' || to_char(_entry_date, 'YYYYMM') || '-' ||
          lpad(public.next_document_number(_org, 'journal', to_char(_entry_date,'YYYYMM'))::text, 5, '0');

  insert into public.journal_entries (organization_id, entry_no, entry_date, memo, source_type, source_id, status, posted_at, posted_by)
  values (_org, v_no, _entry_date, _memo, _source_type, _source_id, 'posted', now(), auth.uid())
  returning id into v_entry;

  insert into public.journal_entry_lines (organization_id, entry_id, account_id, debit, credit, party_type, party_id, memo)
  select _org, v_entry, (ln.value->>'account_id')::uuid,
         coalesce((ln.value->>'debit')::numeric, 0), coalesce((ln.value->>'credit')::numeric, 0),
         ln.value->>'party_type', nullif(ln.value->>'party_id','')::uuid, ln.value->>'memo'
  from jsonb_array_elements(_lines) ln;

  return v_entry;
end;
$$;


--
-- Name: post_supplier_bill(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.post_supplier_bill(_org uuid, _bill_id uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  b public.supplier_bills; v_lines jsonb := '[]'::jsonb; v_factor numeric;
  v_running numeric(18,2) := 0; v_amt numeric(18,2); r record; v_entry uuid;
  v_i int := 0; v_count int;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;
  select * into b from public.supplier_bills where id = _bill_id and organization_id = _org for update;
  if b.id is null then raise exception 'bill not found'; end if;
  if b.status <> 'draft' then raise exception 'only draft bills can be posted'; end if;
  if b.grand_total <= 0 then raise exception 'bill total must be greater than zero'; end if;
  if b.subtotal <= 0 then raise exception 'bill has no costed lines'; end if;

  v_factor := b.grand_total / b.subtotal;
  select count(*) into v_count from (
    select 1 from public.supplier_bill_items where bill_id = b.id group by item_type) s;

  for r in
    select item_type, sum(total) as amt
    from public.supplier_bill_items where bill_id = b.id
    group by item_type order by item_type
  loop
    v_i := v_i + 1;
    if v_i = v_count then v_amt := b.grand_total - v_running;
    else v_amt := round(r.amt * v_factor, 2); end if;
    v_running := v_running + v_amt;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account_id', case r.item_type
        when 'ticket' then public.mapped_account(_org,'cos_ticket','5100')
        when 'visa' then public.mapped_account(_org,'cos_visa','5200')
        when 'package' then public.mapped_account(_org,'cos_package','5300')
        else public.mapped_account(_org,'cos_other','6990') end,
      'debit', v_amt, 'credit', 0));
  end loop;

  v_lines := v_lines || jsonb_build_array(jsonb_build_object(
    'account_id', public.mapped_account(_org,'ap','2100'),
    'debit', 0, 'credit', b.grand_total,
    'party_type','supplier','party_id', b.supplier_id));

  v_entry := public.post_journal(_org, b.bill_date, 'supplier_bill', b.id,
    'Supplier bill ' || b.bill_no, v_lines);

  update public.supplier_bills
     set status = 'posted', posted_at = now(), journal_entry_id = v_entry,
         updated_by = auth.uid(), updated_at = now()
   where id = b.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'supplier_bill.post', 'supplier_bills', b.id,
          jsonb_build_object('bill_no', b.bill_no, 'grand_total', b.grand_total));
  return v_entry;
end;
$$;


--
-- Name: recompute_bill_payment_status(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recompute_bill_payment_status(_bill_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_total numeric(18,2); v_paid numeric(18,2);
begin
  select grand_total into v_total from public.supplier_bills where id = _bill_id;
  select coalesce(sum(spa.amount),0) into v_paid
  from public.supplier_payment_allocations spa
  join public.supplier_payments sp on sp.id = spa.payment_id and sp.status = 'posted'
  where spa.bill_id = _bill_id;
  update public.supplier_bills set
    payment_status = (case when v_paid <= 0 then 'unpaid'
                         when v_paid >= v_total then 'paid'
                         else 'partial' end)::public.settlement_status,
    updated_at = now()
  where id = _bill_id;
end;
$$;


--
-- Name: recompute_invoice_payment_status(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recompute_invoice_payment_status(_invoice_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_total numeric(18,2); v_paid numeric(18,2);
begin
  select grand_total into v_total from public.invoices where id = _invoice_id;
  select coalesce(sum(pa.amount),0) into v_paid
  from public.payment_allocations pa
  join public.client_payments cp on cp.id = pa.payment_id and cp.status = 'posted'
  where pa.invoice_id = _invoice_id;
  update public.invoices set
    payment_status = (case when v_paid <= 0 then 'unpaid'
                         when v_paid >= v_total then 'paid' else 'partial' end)::public.settlement_status,
    updated_at = now()
  where id = _invoice_id;
end;
$$;


--
-- Name: record_expense(uuid, uuid, uuid, numeric, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.record_expense(_org uuid, _expense_account_id uuid, _financial_account_id uuid, _amount numeric, _expense_date date DEFAULT CURRENT_DATE, _memo text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_amount numeric(18,2) := round(coalesce(_amount, 0), 2);
  v_date date := coalesce(_expense_date, current_date);
  v_cash uuid;
  v_no text;
  v_entry uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'expense.create') then
    raise exception 'permission denied: expense.create';
  end if;
  if v_amount <= 0 then raise exception 'amount must be greater than zero'; end if;
  if not exists (select 1 from public.accounts
                 where id = _expense_account_id and organization_id = _org
                   and is_active and type in ('expense', 'cost_of_sales')) then
    raise exception 'choose an active expense account of this organization';
  end if;
  select account_id into v_cash from public.financial_accounts
   where id = _financial_account_id and organization_id = _org and is_active;
  if v_cash is null then raise exception 'choose the cash, bank or mobile account it was paid from'; end if;

  v_no := 'JE-' || to_char(v_date, 'YYYYMM') || '-' ||
          lpad(public.next_document_number(_org, 'journal', to_char(v_date, 'YYYYMM'))::text, 5, '0');
  insert into public.journal_entries (organization_id, entry_no, entry_date, memo, source_type, source_id, status, posted_at, posted_by)
  values (_org, v_no, v_date, nullif(btrim(_memo), ''), 'expense', _financial_account_id, 'posted', now(), auth.uid())
  returning id into v_entry;
  insert into public.journal_entry_lines (organization_id, entry_id, account_id, debit, credit, memo)
  values (_org, v_entry, _expense_account_id, v_amount, 0, nullif(btrim(_memo), '')),
         (_org, v_entry, v_cash, 0, v_amount, nullif(btrim(_memo), ''));

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'expense.create', 'journal_entries', v_entry,
          jsonb_build_object('entry_no', v_no, 'amount', v_amount, 'expense_account_id', _expense_account_id,
                             'financial_account_id', _financial_account_id, 'expense_date', v_date));
  return v_entry;
end;
$$;


--
-- Name: reverse_journal(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reverse_journal(_org uuid, _entry_id uuid, _reason text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  e public.journal_entries;
  v_lines jsonb;
  v_new uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;

  select * into e from public.journal_entries
  where id = _entry_id and organization_id = _org for update;
  if e.id is null then raise exception 'journal entry not found'; end if;
  if e.status <> 'posted' then raise exception 'only posted entries can be reversed'; end if;
  if e.reversed_by_entry_id is not null then raise exception 'entry is already reversed'; end if;
  if coalesce(e.source_type, 'manual') not in ('manual', 'expense') then
    raise exception 'this entry belongs to a document; void or cancel that document instead';
  end if;

  select jsonb_agg(jsonb_build_object(
           'account_id', l.account_id,
           'debit', l.credit,
           'credit', l.debit,
           'party_type', l.party_type,
           'party_id', l.party_id,
           'memo', l.memo))
    into v_lines
  from public.journal_entry_lines l
  where l.entry_id = e.id;

  v_new := public.post_journal(
    _org, current_date, 'reversal', e.id,
    coalesce(nullif(_reason,''), 'Reversal of ' || e.entry_no),
    v_lines);

  update public.journal_entries
     set status = 'reversed', reversed_by_entry_id = v_new
   where id = e.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'journal.reverse', 'journal_entries', e.id,
          jsonb_build_object('entry_no', e.entry_no, 'status', 'posted'),
          jsonb_build_object('reversed_by_entry_id', v_new, 'reason', _reason));

  return v_new;
end;
$$;


--
-- Name: revoke_api_key(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.revoke_api_key(_org uuid, _key_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'Not allowed to manage API keys';
  end if;
  update api_keys set revoked_at = now()
  where id = _key_id and organization_id = _org and revoked_at is null;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id)
  values (_org, auth.uid(), 'api_key.revoke', 'api_keys', _key_id);
end $$;


--
-- Name: seed_org_defaults(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.seed_org_defaults(_org uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  r record;
  v_role uuid;
  v_cash uuid;
begin
  -- roles
  for r in select * from (values
      ('Owner','owner'),('Admin','admin'),('Manager','manager'),('Accountant','accountant'),
      ('Ticketing Executive','ticketing'),('Visa Executive','visa'),('Sales Executive','sales'),('Viewer','viewer')
    ) as t(name, slug)
  loop
    insert into public.roles (organization_id, name, slug, is_system)
    values (_org, r.name, r.slug, true)
    on conflict (organization_id, slug) do nothing;
  end loop;

  -- owner + admin: everything
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl cross join public.permissions p
  where rl.organization_id = _org and rl.slug in ('owner','admin')
  on conflict do nothing;

  -- manager
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code like '%.view' or p.code in ('client.create','client.update','ticket.create','ticket.update',
      'visa.create','visa.update','package.create','package.update','invoice.create','invoice.update',
      'expense.approve','report.view_profit','document.upload')
  where rl.organization_id = _org and rl.slug = 'manager'
  on conflict do nothing;

  -- accountant
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code like '%.view' or p.code in ('invoice.create','invoice.update','invoice.cancel',
      'payment.create','payment.void','supplier_payment.create','expense.create','expense.approve',
      'accounting.post','report.view_profit','document.upload')
  where rl.organization_id = _org and rl.slug = 'accountant'
  on conflict do nothing;

  -- ticketing executive
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code in ('ticket.view','ticket.create','ticket.update','client.view','client.create',
      'invoice.view','invoice.create','report.view','document.view','document.upload')
  where rl.organization_id = _org and rl.slug = 'ticketing'
  on conflict do nothing;

  -- visa executive
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code in ('visa.view','visa.create','visa.update','client.view','client.create',
      'invoice.view','invoice.create','document.view','document.upload','report.view')
  where rl.organization_id = _org and rl.slug = 'visa'
  on conflict do nothing;

  -- sales executive
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code in ('client.view','client.create','ticket.view','ticket.create','visa.view','visa.create','payment.view','report.view')
  where rl.organization_id = _org and rl.slug = 'sales'
  on conflict do nothing;

  -- viewer
  insert into public.role_permissions (role_id, permission_code)
  select rl.id, p.code from public.roles rl join public.permissions p on
    p.code like '%.view' and p.code <> 'report.view_profit'
  where rl.organization_id = _org and rl.slug = 'viewer'
  on conflict do nothing;

  -- chart of accounts
  insert into public.accounts (organization_id, code, name, type, is_system) values
   (_org,'1000','Assets','asset',true),
   (_org,'1100','Cash','asset',true),
   (_org,'1200','Bank','asset',true),
   (_org,'1300','Mobile Banking','asset',true),
   (_org,'1400','Accounts Receivable','asset',true),
   (_org,'1500','Advance to Suppliers','asset',true),
   (_org,'2000','Liabilities','liability',true),
   (_org,'2100','Accounts Payable','liability',true),
   (_org,'2200','Tax Payable','liability',true),
   (_org,'2300','Customer Advances','liability',true),
   (_org,'3000','Equity','equity',true),
   (_org,'3100','Owner''s Capital','equity',true),
   (_org,'3900','Opening Balance Equity','equity',true),
   (_org,'4000','Revenue','revenue',true),
   (_org,'4100','Ticket Revenue','revenue',true),
   (_org,'4200','Visa Revenue','revenue',true),
   (_org,'4300','Package Revenue','revenue',true),
   (_org,'4900','Other Revenue','revenue',true),
   (_org,'5000','Cost of Sales','cost_of_sales',true),
   (_org,'5100','Ticket Cost','cost_of_sales',true),
   (_org,'5200','Visa Cost','cost_of_sales',true),
   (_org,'5300','Package Cost','cost_of_sales',true),
   (_org,'6000','Expenses','expense',true),
   (_org,'6100','Rent','expense',true),
   (_org,'6200','Salary','expense',true),
   (_org,'6300','Utilities','expense',true),
   (_org,'6400','Internet','expense',true),
   (_org,'6500','Advertising','expense',true),
   (_org,'6600','Transport','expense',true),
   (_org,'6700','Stationery','expense',true),
   (_org,'6800','Commission','expense',true),
   (_org,'6900','Bank Charges','expense',true),
   (_org,'6990','Other Expense','expense',true)
  on conflict (organization_id, code) do nothing;

  -- default cash account
  select id into v_cash from public.accounts where organization_id = _org and code = '1100';
  insert into public.financial_accounts (organization_id, name, kind, account_id)
  select _org, 'Office Cash', 'cash', v_cash
  where not exists (select 1 from public.financial_accounts where organization_id = _org);
end;
$$;


--
-- Name: set_account_mapping(uuid, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_account_mapping(_org uuid, _key text, _account_id uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_expected account_type; v_type account_type; v_id uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  v_expected := public.mapping_expected_type(_key);
  if v_expected is null then raise exception 'unknown posting role: %', _key; end if;
  select type into v_type from public.accounts
   where id = _account_id and organization_id = _org and is_active;
  if v_type is null then raise exception 'account not found in organization'; end if;
  if v_type <> v_expected and not (_key like 'cos_%' and v_type = 'expense') then
    raise exception 'account type % does not fit posting role %', v_type, _key;
  end if;

  insert into public.account_mappings (organization_id, mapping_key, account_id)
  values (_org, _key, _account_id)
  on conflict (organization_id, mapping_key)
    do update set account_id = excluded.account_id, updated_at = now()
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'account_mapping.set', 'account_mappings', v_id,
          jsonb_build_object('mapping_key', _key, 'account_id', _account_id));
  return v_id;
end;
$$;


--
-- Name: set_member_active(uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_member_active(_org uuid, _member uuid, _active boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare _uid uuid;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  select user_id into _uid from org_members where id = _member and organization_id = _org;
  if _uid is null then raise exception 'Member not found'; end if;
  if _uid = auth.uid() then raise exception 'You cannot deactivate yourself'; end if;
  update org_members set is_active = _active, updated_at = now() where id = _member;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), case when _active then 'member.activate' else 'member.deactivate' end,
          'org_members', _member, jsonb_build_object('is_active', _active));
end $$;


--
-- Name: set_member_branch(uuid, uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_member_branch(_org uuid, _member uuid, _branch uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  if _branch is not null and not exists (select 1 from branches where id = _branch and organization_id = _org) then
    raise exception 'Branch not found';
  end if;
  update org_members set branch_id = _branch, updated_at = now()
  where id = _member and organization_id = _org;
end $$;


--
-- Name: set_member_role(uuid, uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_member_role(_org uuid, _member uuid, _role uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare _uid uuid;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  select user_id into _uid from org_members where id = _member and organization_id = _org;
  if _uid is null then raise exception 'Member not found'; end if;
  if _uid = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if not exists (select 1 from roles where id = _role and organization_id = _org) then
    raise exception 'Role not found';
  end if;
  update org_members set role_id = _role, updated_at = now() where id = _member;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'member.role', 'org_members', _member, jsonb_build_object('role_id', _role));
end $$;


--
-- Name: set_role_permissions(uuid, uuid, text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_role_permissions(_org uuid, _role uuid, _codes text[]) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare _is_system boolean;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage roles';
  end if;
  select is_system into _is_system from roles where id = _role and organization_id = _org;
  if _is_system is null then raise exception 'Role not found'; end if;
  if _is_system then raise exception 'Standard roles cannot be edited'; end if;
  if exists (select 1 from unnest(coalesce(_codes,'{}'::text[])) c
             where c not in (select code from permissions)) then
    raise exception 'Unknown permission code';
  end if;
  delete from role_permissions where role_id = _role;
  insert into role_permissions (role_id, permission_code)
  select _role, c from unnest(coalesce(_codes,'{}'::text[])) c;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'role.permissions', 'roles', _role, jsonb_build_object('codes', to_jsonb(_codes)));
end $$;


--
-- Name: ticket_lifecycle_action(uuid, uuid, public.ticket_txn_type, date, numeric, numeric, numeric, numeric, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ticket_lifecycle_action(_org uuid, _ticket_id uuid, _action public.ticket_txn_type, _txn_date date DEFAULT CURRENT_DATE, _fare_difference numeric DEFAULT 0, _airline_penalty numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _agency_service_charge numeric DEFAULT 0, _customer_charge numeric DEFAULT 0, _refundable_amount numeric DEFAULT 0, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  t public.tickets;
  v_perm text;
  v_to public.ticket_status;
  v_cost_delta numeric(18,2) := 0;
  v_profit_delta numeric(18,2) := 0;
  v_txn uuid;
begin
  select * into t from public.tickets where id = _ticket_id and organization_id = _org for update;
  if t.id is null then
    raise exception 'ticket not found in this organization';
  end if;

  v_perm := case _action
    when 'reissue' then 'ticket.update'
    when 'void' then 'ticket.cancel'
    when 'cancel' then 'ticket.cancel'
    when 'refund_request' then 'ticket.refund'
    when 'refund' then 'ticket.refund'
    else 'ticket.update' end;

  if not public.has_permission(auth.uid(), _org, v_perm) then
    raise exception 'permission denied: %', v_perm;
  end if;

  if _action = 'issue' then
    raise exception 'tickets are issued at creation';
  end if;

  v_to := case _action
    when 'reissue' then 'reissued'::public.ticket_status
    when 'void' then 'void'::public.ticket_status
    when 'cancel' then 'cancelled'::public.ticket_status
    when 'refund_request' then 'refund_requested'::public.ticket_status
    when 'refund' then 'refunded'::public.ticket_status
  end;

  if _action in ('void') and t.status not in ('booked','issued') then
    raise exception 'only a booked or issued ticket can be voided (current: %)', t.status;
  end if;
  if _action in ('reissue') and t.status not in ('issued','reissued') then
    raise exception 'only an issued ticket can be reissued (current: %)', t.status;
  end if;
  if _action in ('cancel') and t.status not in ('booked','issued','reissued') then
    raise exception 'this ticket can no longer be cancelled (current: %)', t.status;
  end if;
  if _action = 'refund_request' and t.status not in ('issued','reissued','cancelled') then
    raise exception 'a refund can only be requested for an issued, reissued or cancelled ticket (current: %)', t.status;
  end if;
  if _action = 'refund' and t.status <> 'refund_requested' then
    raise exception 'a refund must be requested before it is paid (current: %)', t.status;
  end if;

  if _action = 'reissue' then
    v_cost_delta := coalesce(_fare_difference,0) + coalesce(_airline_penalty,0) + coalesce(_supplier_fee,0);
    v_profit_delta := coalesce(_customer_charge,0) + coalesce(_agency_service_charge,0) - v_cost_delta;
    update public.tickets
      set supplier_fee = supplier_fee + v_cost_delta,
          service_charge = service_charge + coalesce(_agency_service_charge,0),
          selling_price = selling_price + coalesce(_customer_charge,0) + coalesce(_agency_service_charge,0),
          status = v_to, updated_by = auth.uid()
      where id = _ticket_id;
  elsif _action in ('void','cancel') then
    v_cost_delta := coalesce(_airline_penalty,0) + coalesce(_supplier_fee,0);
    v_profit_delta := coalesce(_customer_charge,0) - v_cost_delta;
    update public.tickets set status = v_to, updated_by = auth.uid() where id = _ticket_id;
  else
    update public.tickets set status = v_to, updated_by = auth.uid() where id = _ticket_id;
  end if;

  insert into public.ticket_transactions (organization_id, ticket_id, txn_type, txn_date,
    from_status, to_status, fare_difference, airline_penalty, supplier_fee,
    agency_service_charge, customer_charge, supplier_cost_delta, profit_delta,
    refundable_amount, notes, created_by)
  values (_org, _ticket_id, _action, coalesce(_txn_date, current_date), t.status, v_to,
    coalesce(_fare_difference,0), coalesce(_airline_penalty,0), coalesce(_supplier_fee,0),
    coalesce(_agency_service_charge,0), coalesce(_customer_charge,0), v_cost_delta, v_profit_delta,
    coalesce(_refundable_amount,0), _notes, auth.uid())
  returning id into v_txn;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'ticket.' || _action::text, 'tickets', _ticket_id,
    jsonb_build_object('status', t.status),
    jsonb_build_object('status', v_to, 'transaction_id', v_txn));

  return v_txn;
end;
$$;


--
-- Name: tickets_derive(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.tickets_derive() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if coalesce(new.supplier_base_fare,0) + coalesce(new.supplier_tax,0) + coalesce(new.supplier_fee,0) > 0 then
    new.supplier_cost := coalesce(new.supplier_base_fare,0) + coalesce(new.supplier_tax,0) + coalesce(new.supplier_fee,0);
  end if;
  new.profit := coalesce(new.selling_price,0) - coalesce(new.supplier_cost,0)
                - coalesce(new.discount,0) - coalesce(new.direct_expense,0);
  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin new.updated_at := now(); return new; end; $$;


--
-- Name: update_account(uuid, uuid, text, text, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_account(_org uuid, _account_id uuid, _name text DEFAULT NULL::text, _code text DEFAULT NULL::text, _parent_id uuid DEFAULT NULL::uuid, _is_active boolean DEFAULT NULL::boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare a public.accounts;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  select * into a from public.accounts where id = _account_id and organization_id = _org for update;
  if a.id is null then raise exception 'account not found'; end if;

  if _code is not null and trim(_code) <> a.code then
    if a.is_system then raise exception 'built-in account codes cannot be changed'; end if;
    if exists (select 1 from public.accounts where organization_id = _org and code = trim(_code)) then
      raise exception 'account code % already exists', trim(_code);
    end if;
  end if;
  if _is_active is false then
    if a.is_system then raise exception 'built-in accounts cannot be deactivated'; end if;
    if exists (select 1 from public.account_mappings where organization_id = _org and account_id = a.id) then
      raise exception 'account is still assigned to a posting role';
    end if;
    if exists (select 1 from public.financial_accounts where organization_id = _org and account_id = a.id and is_active) then
      raise exception 'account is still linked to a cash, bank or mobile account';
    end if;
  end if;
  if _parent_id is not null then
    if _parent_id = a.id then raise exception 'an account cannot be its own parent'; end if;
    if not exists (select 1 from public.accounts where id = _parent_id and organization_id = _org) then
      raise exception 'parent account not found in organization';
    end if;
  end if;

  update public.accounts set
    name = coalesce(nullif(trim(_name),''), name),
    code = case when _code is not null and not a.is_system then trim(_code) else code end,
    parent_id = coalesce(_parent_id, parent_id),
    is_active = coalesce(_is_active, is_active)
  where id = a.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'account.update', 'accounts', a.id,
          to_jsonb(a), jsonb_build_object('name', _name, 'code', _code, 'is_active', _is_active));
  return a.id;
end;
$$;


--
-- Name: update_financial_account(uuid, uuid, text, uuid, text, text, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_financial_account(_org uuid, _financial_account_id uuid, _name text DEFAULT NULL::text, _account_id uuid DEFAULT NULL::uuid, _bank_name text DEFAULT NULL::text, _account_no text DEFAULT NULL::text, _is_active boolean DEFAULT NULL::boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare f public.financial_accounts; v_type account_type;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  select * into f from public.financial_accounts
   where id = _financial_account_id and organization_id = _org for update;
  if f.id is null then raise exception 'financial account not found'; end if;

  if _account_id is not null then
    select type into v_type from public.accounts
     where id = _account_id and organization_id = _org and is_active;
    if v_type is null then raise exception 'ledger account not found in organization'; end if;
    if v_type <> 'asset' then raise exception 'cash, bank and mobile accounts must map to an asset account'; end if;
  end if;

  update public.financial_accounts set
    name = coalesce(nullif(trim(_name),''), name),
    account_id = coalesce(_account_id, account_id),
    bank_name = coalesce(nullif(trim(_bank_name),''), bank_name),
    account_no = coalesce(nullif(trim(_account_no),''), account_no),
    is_active = coalesce(_is_active, is_active),
    updated_at = now()
  where id = f.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'financial_account.update', 'financial_accounts', f.id,
          to_jsonb(f), jsonb_build_object('name', _name, 'account_id', _account_id, 'is_active', _is_active));
  return f.id;
end;
$$;


--
-- Name: upsert_airline_fare(uuid, uuid, text, text, public.cabin_class, public.trip_type, numeric, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.upsert_airline_fare(_org uuid, _airline_id uuid, _origin text, _destination text, _cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class, _trip_type public.trip_type DEFAULT 'oneway'::public.trip_type, _supplier_base_fare numeric DEFAULT 0, _supplier_tax numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _selling_price numeric DEFAULT 0) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_id uuid;
  v_currency char(3);
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  if coalesce(btrim(_origin),'') = '' or coalesce(btrim(_destination),'') = '' then
    raise exception 'origin and destination are required';
  end if;
  select base_currency into v_currency from public.organizations where id = _org;

  insert into public.airline_fares (organization_id, airline_id, origin, destination, cabin_class,
    trip_type, supplier_base_fare, supplier_tax, supplier_fee, selling_price, currency, created_by)
  values (_org, _airline_id, upper(btrim(_origin)), upper(btrim(_destination)),
    coalesce(_cabin_class,'economy'), coalesce(_trip_type,'oneway'),
    coalesce(_supplier_base_fare,0), coalesce(_supplier_tax,0), coalesce(_supplier_fee,0),
    coalesce(_selling_price,0), coalesce(v_currency,'BDT'), auth.uid())
  on conflict (organization_id, airline_id, upper(origin), upper(destination), cabin_class, trip_type)
  do update set supplier_base_fare = excluded.supplier_base_fare,
                supplier_tax = excluded.supplier_tax,
                supplier_fee = excluded.supplier_fee,
                selling_price = excluded.selling_price,
                is_active = true,
                updated_at = now()
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'airline_fare.upsert', 'airline_fares', v_id,
          jsonb_build_object('airline_id', _airline_id, 'origin', upper(btrim(_origin)),
                             'destination', upper(btrim(_destination)),
                             'selling_price', coalesce(_selling_price,0)));

  return v_id;
end;
$$;


--
-- Name: visa_derive(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.visa_derive() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  new.supplier_cost := coalesce(new.embassy_fee,0) + coalesce(new.supplier_fee,0);
  new.profit := coalesce(new.selling_price,0) - new.supplier_cost
                - coalesce(new.discount,0) - coalesce(new.direct_expense,0);
  new.country := upper(btrim(new.country));
  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: visa_lifecycle_action(uuid, uuid, public.visa_txn_type, date, numeric, numeric, numeric, numeric, numeric, text, date, date, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.visa_lifecycle_action(_org uuid, _application_id uuid, _action public.visa_txn_type, _txn_date date DEFAULT CURRENT_DATE, _penalty numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _agency_service_charge numeric DEFAULT 0, _customer_charge numeric DEFAULT 0, _refundable_amount numeric DEFAULT 0, _visa_number text DEFAULT NULL::text, _visa_issue_date date DEFAULT NULL::date, _visa_expiry_date date DEFAULT NULL::date, _notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v public.visa_applications;
  v_perm text;
  v_to public.visa_status;
  v_cost_delta numeric(18,2) := 0;
  v_profit_delta numeric(18,2) := 0;
  v_txn uuid;
begin
  select * into v from public.visa_applications
   where id = _application_id and organization_id = _org for update;
  if v.id is null then
    raise exception 'visa application not found in this organization';
  end if;

  v_perm := case _action
    when 'cancel' then 'visa.cancel'
    when 'refund' then 'visa.refund'
    else 'visa.update' end;
  if not public.has_permission(auth.uid(), _org, v_perm) then
    raise exception 'permission denied: %', v_perm;
  end if;
  if _action = 'create' then
    raise exception 'applications are created through the new application form';
  end if;

  v_to := case _action
    when 'submit' then 'submitted'::public.visa_status
    when 'process' then 'in_process'::public.visa_status
    when 'approve' then 'approved'::public.visa_status
    when 'reject' then 'rejected'::public.visa_status
    when 'deliver' then 'delivered'::public.visa_status
    when 'cancel' then 'cancelled'::public.visa_status
    when 'refund' then 'refunded'::public.visa_status
  end;

  if _action = 'submit' and v.status <> 'draft' then
    raise exception 'only a draft application can be submitted (current: %)', v.status;
  end if;
  if _action = 'process' and v.status <> 'submitted' then
    raise exception 'only a submitted application can move into process (current: %)', v.status;
  end if;
  if _action in ('approve','reject') and v.status not in ('submitted','in_process') then
    raise exception 'a decision needs a submitted or in-process application (current: %)', v.status;
  end if;
  if _action = 'deliver' and v.status <> 'approved' then
    raise exception 'only an approved visa can be delivered (current: %)', v.status;
  end if;
  if _action = 'cancel' and v.status not in ('draft','submitted','in_process') then
    raise exception 'this application can no longer be cancelled (current: %)', v.status;
  end if;
  if _action = 'refund' and v.status not in ('rejected','cancelled') then
    raise exception 'only a rejected or cancelled application can be refunded (current: %)', v.status;
  end if;

  v_cost_delta := coalesce(_penalty,0) + coalesce(_supplier_fee,0);
  v_profit_delta := coalesce(_customer_charge,0) + coalesce(_agency_service_charge,0) - v_cost_delta;

  update public.visa_applications set
    supplier_fee = supplier_fee + v_cost_delta,
    service_charge = service_charge + coalesce(_agency_service_charge,0),
    selling_price = selling_price + coalesce(_customer_charge,0) + coalesce(_agency_service_charge,0),
    status = v_to,
    submitted_date = case when _action = 'submit' then coalesce(_txn_date, current_date) else submitted_date end,
    decision_date = case when _action in ('approve','reject') then coalesce(_txn_date, current_date) else decision_date end,
    visa_number = coalesce(nullif(btrim(_visa_number),''), visa_number),
    visa_issue_date = coalesce(_visa_issue_date, visa_issue_date),
    visa_expiry_date = coalesce(_visa_expiry_date, visa_expiry_date),
    updated_by = auth.uid()
  where id = _application_id;

  insert into public.visa_transactions (organization_id, application_id, txn_type, txn_date,
    from_status, to_status, penalty, supplier_fee, agency_service_charge, customer_charge,
    refundable_amount, supplier_cost_delta, profit_delta, notes, created_by)
  values (_org, _application_id, _action, coalesce(_txn_date, current_date), v.status, v_to,
    coalesce(_penalty,0), coalesce(_supplier_fee,0), coalesce(_agency_service_charge,0),
    coalesce(_customer_charge,0), coalesce(_refundable_amount,0), v_cost_delta, v_profit_delta,
    nullif(btrim(_notes),''), auth.uid())
  returning id into v_txn;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'visa.' || _action::text, 'visa_applications', _application_id,
    jsonb_build_object('status', v.status),
    jsonb_build_object('status', v_to, 'transaction_id', v_txn));

  return v_txn;
end;
$$;


--
-- Name: void_invoice(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.void_invoice(_org uuid, _invoice_id uuid, _reason text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare inv public.invoices; v_lines jsonb; v_entry uuid; v_paid numeric(18,2);
begin
  if not public.has_permission(auth.uid(), _org, 'invoice.cancel') then
    raise exception 'permission denied: invoice.cancel';
  end if;
  select * into inv from public.invoices where id = _invoice_id and organization_id = _org for update;
  if inv.id is null then raise exception 'invoice not found'; end if;
  if inv.status not in ('draft','posted') then raise exception 'invoice is already closed'; end if;

  select coalesce(sum(pa.amount),0) into v_paid
  from public.payment_allocations pa
  join public.client_payments cp on cp.id = pa.payment_id and cp.status = 'posted'
  where pa.invoice_id = inv.id;
  if v_paid > 0 then raise exception 'invoice has payments allocated to it; refund them first'; end if;

  if inv.status = 'posted' then
    select jsonb_agg(jsonb_build_object('account_id', l.account_id,
             'debit', l.credit, 'credit', l.debit,
             'party_type', l.party_type, 'party_id', l.party_id))
      into v_lines
    from public.journal_entry_lines l where l.entry_id = inv.journal_entry_id;

    v_entry := public.post_journal(_org, current_date, 'invoice_void', inv.id,
      'Void invoice ' || inv.invoice_no || coalesce(' — ' || _reason, ''), v_lines);
    update public.journal_entries set status = 'reversed', reversed_by_entry_id = v_entry
     where id = inv.journal_entry_id;
  end if;

  update public.invoices set status = 'void', reversal_entry_id = v_entry,
         updated_by = auth.uid(), updated_at = now()
   where id = inv.id;

  update public.tickets set invoice_id = null, updated_at = now()
   where organization_id = _org and invoice_id = inv.id;
  update public.visa_applications set invoice_id = null, updated_at = now()
   where organization_id = _org and invoice_id = inv.id;
  delete from public.invoice_items where invoice_id = inv.id and ref_id is not null;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'invoice.void', 'invoices', inv.id,
          jsonb_build_object('status', inv.status),
          jsonb_build_object('status', 'void', 'reason', _reason));
  return v_entry;
end;
$$;


--
-- Name: void_supplier_bill(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.void_supplier_bill(_org uuid, _bill_id uuid, _reason text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare b public.supplier_bills; v_entry uuid; v_lines jsonb; v_paid numeric(18,2);
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;
  select * into b from public.supplier_bills where id = _bill_id and organization_id = _org for update;
  if b.id is null then raise exception 'bill not found'; end if;
  if b.status = 'void' then raise exception 'bill is already void'; end if;

  select coalesce(sum(spa.amount),0) into v_paid
  from public.supplier_payment_allocations spa
  join public.supplier_payments sp on sp.id = spa.payment_id and sp.status = 'posted'
  where spa.bill_id = b.id;
  if v_paid > 0 then raise exception 'bill has payments allocated; void the payment first'; end if;

  if b.status = 'posted' then
    select jsonb_agg(jsonb_build_object('account_id', l.account_id,
             'debit', l.credit, 'credit', l.debit,
             'party_type', l.party_type, 'party_id', l.party_id))
      into v_lines
    from public.journal_entry_lines l where l.entry_id = b.journal_entry_id;

    v_entry := public.post_journal(_org, current_date, 'supplier_bill_void', b.id,
      'Void of supplier bill ' || b.bill_no || coalesce(' — ' || _reason, ''), v_lines);

    update public.journal_entries set status = 'reversed', reversed_by_entry_id = v_entry
     where id = b.journal_entry_id;
  end if;

  update public.supplier_bills
     set status = 'void', reversal_entry_id = v_entry, updated_by = auth.uid(), updated_at = now()
   where id = b.id;

  update public.tickets set supplier_bill_id = null, updated_at = now()
   where organization_id = _org and supplier_bill_id = b.id;
  delete from public.supplier_bill_items where bill_id = b.id and ref_table = 'tickets';

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'supplier_bill.void', 'supplier_bills', b.id,
          jsonb_build_object('bill_no', b.bill_no, 'reason', _reason));
  return v_entry;
end;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: account_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_mappings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    mapping_key text NOT NULL,
    account_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    type public.account_type NOT NULL,
    parent_id uuid,
    is_system boolean DEFAULT false NOT NULL,
    currency character(3),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: airline_fares; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.airline_fares (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    airline_id uuid NOT NULL,
    origin text NOT NULL,
    destination text NOT NULL,
    cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class NOT NULL,
    trip_type public.trip_type DEFAULT 'oneway'::public.trip_type NOT NULL,
    supplier_base_fare numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_tax numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    selling_price numeric(18,2) DEFAULT 0 NOT NULL,
    currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT airline_fares_selling_price_check CHECK ((selling_price >= (0)::numeric)),
    CONSTRAINT airline_fares_supplier_base_fare_check CHECK ((supplier_base_fare >= (0)::numeric)),
    CONSTRAINT airline_fares_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric)),
    CONSTRAINT airline_fares_supplier_tax_check CHECK ((supplier_tax >= (0)::numeric))
);


--
-- Name: airlines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.airlines (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    iata_code text,
    icao_code text,
    country text,
    default_supplier_id uuid,
    notes text,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    environment text DEFAULT 'live'::text NOT NULL,
    key_prefix text NOT NULL,
    key_hash text NOT NULL,
    last_used_at timestamp with time zone,
    revoked_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT api_keys_environment_check CHECK ((environment = ANY (ARRAY['live'::text, 'test'::text])))
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    user_id uuid,
    action text NOT NULL,
    entity_type text,
    entity_id uuid,
    old_data jsonb,
    new_data jsonb,
    ip text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: booking_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.booking_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    booking_id uuid NOT NULL,
    txn_type public.booking_txn_type NOT NULL,
    txn_date date DEFAULT CURRENT_DATE NOT NULL,
    from_status public.booking_status,
    to_status public.booking_status NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bookings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    booking_no text NOT NULL,
    client_id uuid NOT NULL,
    passenger_id uuid,
    airline_id uuid,
    pnr text,
    gds text,
    airline_name text,
    cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class NOT NULL,
    trip_type public.trip_type DEFAULT 'oneway'::public.trip_type NOT NULL,
    origin text,
    destination text,
    pax integer DEFAULT 1 NOT NULL,
    booking_date date DEFAULT CURRENT_DATE NOT NULL,
    departure_date date,
    return_date date,
    hold_deadline timestamp with time zone,
    quoted_fare numeric(18,2) DEFAULT 0 NOT NULL,
    estimated_cost numeric(18,2) DEFAULT 0 NOT NULL,
    currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    status public.booking_status DEFAULT 'inquiry'::public.booking_status NOT NULL,
    remarks text,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    hotel_name text,
    hotel_check_in date,
    hotel_check_out date,
    CONSTRAINT bookings_estimated_cost_check CHECK ((estimated_cost >= (0)::numeric)),
    CONSTRAINT bookings_pax_check CHECK ((pax > 0)),
    CONSTRAINT bookings_quoted_fare_check CHECK ((quoted_fare >= (0)::numeric))
);


--
-- Name: branches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    code text,
    phone text,
    address text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: client_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    client_id uuid NOT NULL,
    payment_no text NOT NULL,
    amount numeric(18,2) NOT NULL,
    received_at date DEFAULT CURRENT_DATE NOT NULL,
    financial_account_id uuid NOT NULL,
    method public.payment_method DEFAULT 'cash'::public.payment_method NOT NULL,
    reference text,
    notes text,
    status public.doc_status DEFAULT 'posted'::public.doc_status NOT NULL,
    journal_entry_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT client_payments_amount_check CHECK ((amount > (0)::numeric))
);


--
-- Name: clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    client_code text NOT NULL,
    type public.client_type DEFAULT 'individual'::public.client_type NOT NULL,
    name text NOT NULL,
    company text,
    phone text,
    phone_alt text,
    email text,
    address text,
    country text,
    nid text,
    passport_no text,
    opening_balance numeric(18,2) DEFAULT 0 NOT NULL,
    credit_limit numeric(18,2) DEFAULT 0 NOT NULL,
    notes text,
    status public.party_status DEFAULT 'active'::public.party_status NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT clients_credit_limit_check CHECK ((credit_limit >= (0)::numeric)),
    CONSTRAINT clients_opening_balance_check CHECK ((opening_balance >= (0)::numeric))
);


--
-- Name: document_sequences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.document_sequences (
    organization_id uuid NOT NULL,
    doc_type text NOT NULL,
    period text DEFAULT ''::text NOT NULL,
    next_value bigint DEFAULT 1 NOT NULL
);


--
-- Name: financial_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.financial_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    kind public.financial_account_kind NOT NULL,
    account_id uuid NOT NULL,
    bank_name text,
    account_no text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: integrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.integrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    provider text NOT NULL,
    is_connected boolean DEFAULT false NOT NULL,
    config jsonb DEFAULT '{}'::jsonb NOT NULL,
    connected_at timestamp with time zone,
    connected_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: invoice_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoice_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    invoice_id uuid NOT NULL,
    item_type public.bill_item_type DEFAULT 'other'::public.bill_item_type NOT NULL,
    ref_table text,
    ref_id uuid,
    description text NOT NULL,
    qty numeric(18,2) DEFAULT 1 NOT NULL,
    unit_price numeric(18,2) DEFAULT 0 NOT NULL,
    total numeric(18,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT invoice_items_qty_check CHECK ((qty > (0)::numeric)),
    CONSTRAINT invoice_items_total_check CHECK ((total >= (0)::numeric)),
    CONSTRAINT invoice_items_unit_price_check CHECK ((unit_price >= (0)::numeric))
);


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    client_id uuid NOT NULL,
    invoice_no text NOT NULL,
    invoice_date date DEFAULT CURRENT_DATE NOT NULL,
    due_date date,
    reference text,
    subtotal numeric(18,2) DEFAULT 0 NOT NULL,
    discount numeric(18,2) DEFAULT 0 NOT NULL,
    tax numeric(18,2) DEFAULT 0 NOT NULL,
    grand_total numeric(18,2) DEFAULT 0 NOT NULL,
    status public.doc_status DEFAULT 'draft'::public.doc_status NOT NULL,
    payment_status public.settlement_status DEFAULT 'unpaid'::public.settlement_status NOT NULL,
    notes text,
    journal_entry_id uuid,
    reversal_entry_id uuid,
    posted_at timestamp with time zone,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT invoices_discount_check CHECK ((discount >= (0)::numeric)),
    CONSTRAINT invoices_grand_total_check CHECK ((grand_total >= (0)::numeric)),
    CONSTRAINT invoices_subtotal_check CHECK ((subtotal >= (0)::numeric)),
    CONSTRAINT invoices_tax_check CHECK ((tax >= (0)::numeric))
);


--
-- Name: journal_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journal_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    entry_no text NOT NULL,
    entry_date date DEFAULT CURRENT_DATE NOT NULL,
    memo text,
    source_type text,
    source_id uuid,
    status public.journal_status DEFAULT 'posted'::public.journal_status NOT NULL,
    reversed_by_entry_id uuid,
    posted_at timestamp with time zone,
    posted_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: journal_entry_lines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journal_entry_lines (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    entry_id uuid NOT NULL,
    account_id uuid NOT NULL,
    debit numeric(18,2) DEFAULT 0 NOT NULL,
    credit numeric(18,2) DEFAULT 0 NOT NULL,
    party_type text,
    party_id uuid,
    memo text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT journal_entry_lines_check CHECK (((debit = (0)::numeric) <> (credit = (0)::numeric))),
    CONSTRAINT journal_entry_lines_credit_check CHECK ((credit >= (0)::numeric)),
    CONSTRAINT journal_entry_lines_debit_check CHECK ((debit >= (0)::numeric))
);


--
-- Name: marketing_leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marketing_leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    source public.lead_source DEFAULT 'manual'::public.lead_source NOT NULL,
    external_id text,
    full_name text,
    phone text,
    email text,
    campaign_name text,
    ad_name text,
    form_name text,
    message text,
    status public.lead_status DEFAULT 'new'::public.lead_status NOT NULL,
    client_id uuid,
    raw jsonb,
    received_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: marketing_webhook_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marketing_webhook_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider text NOT NULL,
    delivery_id text,
    event text,
    payload jsonb NOT NULL,
    organization_id uuid,
    received_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: org_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.org_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    branch_id uuid,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    legal_name text,
    logo_path text,
    phone text,
    email text,
    website text,
    address text,
    country text DEFAULT 'Bangladesh'::text,
    base_currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    timezone text DEFAULT 'Asia/Dhaka'::text NOT NULL,
    invoice_prefix text DEFAULT 'INV'::text NOT NULL,
    fy_start_month integer DEFAULT 7 NOT NULL,
    tax_settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    status public.org_status DEFAULT 'trial'::public.org_status NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT organizations_fy_start_month_check CHECK (((fy_start_month >= 1) AND (fy_start_month <= 12)))
);


--
-- Name: package_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.package_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    package_id uuid NOT NULL,
    txn_type public.package_txn_type NOT NULL,
    txn_date date DEFAULT CURRENT_DATE NOT NULL,
    from_status public.package_status,
    to_status public.package_status NOT NULL,
    penalty numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    agency_service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    customer_charge numeric(18,2) DEFAULT 0 NOT NULL,
    refundable_amount numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost_delta numeric(18,2) DEFAULT 0 NOT NULL,
    profit_delta numeric(18,2) DEFAULT 0 NOT NULL,
    notes text,
    journal_entry_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT package_transactions_agency_service_charge_check CHECK ((agency_service_charge >= (0)::numeric)),
    CONSTRAINT package_transactions_customer_charge_check CHECK ((customer_charge >= (0)::numeric)),
    CONSTRAINT package_transactions_penalty_check CHECK ((penalty >= (0)::numeric)),
    CONSTRAINT package_transactions_refundable_amount_check CHECK ((refundable_amount >= (0)::numeric)),
    CONSTRAINT package_transactions_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric))
);


--
-- Name: packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    booking_no text NOT NULL,
    client_id uuid NOT NULL,
    passenger_id uuid,
    supplier_id uuid,
    supplier_bill_id uuid,
    invoice_id uuid,
    title text NOT NULL,
    destination text,
    package_type text,
    pax integer DEFAULT 1 NOT NULL,
    start_date date,
    end_date date,
    booking_date date DEFAULT CURRENT_DATE NOT NULL,
    hotel_cost numeric(18,2) DEFAULT 0 NOT NULL,
    transport_cost numeric(18,2) DEFAULT 0 NOT NULL,
    other_cost numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost numeric(18,2) DEFAULT 0 NOT NULL,
    service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    discount numeric(18,2) DEFAULT 0 NOT NULL,
    direct_expense numeric(18,2) DEFAULT 0 NOT NULL,
    selling_price numeric(18,2) DEFAULT 0 NOT NULL,
    profit numeric(18,2) DEFAULT 0 NOT NULL,
    currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    status public.package_status DEFAULT 'draft'::public.package_status NOT NULL,
    remarks text,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT packages_direct_expense_check CHECK ((direct_expense >= (0)::numeric)),
    CONSTRAINT packages_discount_check CHECK ((discount >= (0)::numeric)),
    CONSTRAINT packages_hotel_cost_check CHECK ((hotel_cost >= (0)::numeric)),
    CONSTRAINT packages_other_cost_check CHECK ((other_cost >= (0)::numeric)),
    CONSTRAINT packages_pax_check CHECK ((pax > 0)),
    CONSTRAINT packages_selling_price_check CHECK ((selling_price >= (0)::numeric)),
    CONSTRAINT packages_service_charge_check CHECK ((service_charge >= (0)::numeric)),
    CONSTRAINT packages_supplier_cost_check CHECK ((supplier_cost >= (0)::numeric)),
    CONSTRAINT packages_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric)),
    CONSTRAINT packages_transport_cost_check CHECK ((transport_cost >= (0)::numeric))
);


--
-- Name: passengers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.passengers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    client_id uuid NOT NULL,
    title text,
    full_name text NOT NULL,
    dob date,
    gender text,
    nationality text,
    passport_no text,
    passport_issue date,
    passport_expiry date,
    notes text,
    is_active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: payment_allocations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_allocations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    invoice_id uuid NOT NULL,
    amount numeric(18,2) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payment_allocations_amount_check CHECK ((amount > (0)::numeric))
);


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    code text NOT NULL,
    category text NOT NULL,
    description text
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    full_name text,
    email text,
    phone text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_permissions (
    role_id uuid NOT NULL,
    permission_code text NOT NULL
);


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    is_system boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: supplier_bill_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supplier_bill_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    item_type public.bill_item_type DEFAULT 'other'::public.bill_item_type NOT NULL,
    ref_table text,
    ref_id uuid,
    description text NOT NULL,
    qty numeric(12,2) DEFAULT 1 NOT NULL,
    unit_cost numeric(18,2) DEFAULT 0 NOT NULL,
    total numeric(18,2) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT supplier_bill_items_qty_check CHECK ((qty > (0)::numeric)),
    CONSTRAINT supplier_bill_items_total_check CHECK ((total >= (0)::numeric)),
    CONSTRAINT supplier_bill_items_unit_cost_check CHECK ((unit_cost >= (0)::numeric))
);


--
-- Name: supplier_bills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supplier_bills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    supplier_id uuid NOT NULL,
    bill_no text NOT NULL,
    bill_date date DEFAULT CURRENT_DATE NOT NULL,
    due_date date,
    reference text,
    subtotal numeric(18,2) DEFAULT 0 NOT NULL,
    discount numeric(18,2) DEFAULT 0 NOT NULL,
    tax numeric(18,2) DEFAULT 0 NOT NULL,
    grand_total numeric(18,2) DEFAULT 0 NOT NULL,
    status public.doc_status DEFAULT 'draft'::public.doc_status NOT NULL,
    payment_status public.settlement_status DEFAULT 'unpaid'::public.settlement_status NOT NULL,
    notes text,
    journal_entry_id uuid,
    reversal_entry_id uuid,
    posted_at timestamp with time zone,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT supplier_bills_discount_check CHECK ((discount >= (0)::numeric)),
    CONSTRAINT supplier_bills_grand_total_check CHECK ((grand_total >= (0)::numeric)),
    CONSTRAINT supplier_bills_subtotal_check CHECK ((subtotal >= (0)::numeric)),
    CONSTRAINT supplier_bills_tax_check CHECK ((tax >= (0)::numeric))
);


--
-- Name: supplier_payment_allocations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supplier_payment_allocations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    amount numeric(18,2) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT supplier_payment_allocations_amount_check CHECK ((amount > (0)::numeric))
);


--
-- Name: supplier_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supplier_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    supplier_id uuid NOT NULL,
    payment_no text NOT NULL,
    amount numeric(18,2) NOT NULL,
    paid_at date DEFAULT CURRENT_DATE NOT NULL,
    financial_account_id uuid NOT NULL,
    method public.payment_method DEFAULT 'cash'::public.payment_method NOT NULL,
    reference text,
    notes text,
    status public.doc_status DEFAULT 'posted'::public.doc_status NOT NULL,
    journal_entry_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT supplier_payments_amount_check CHECK ((amount > (0)::numeric))
);


--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suppliers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    supplier_code text NOT NULL,
    type public.supplier_type DEFAULT 'other'::public.supplier_type NOT NULL,
    name text NOT NULL,
    contact_person text,
    phone text,
    phone_alt text,
    email text,
    address text,
    country text,
    opening_balance numeric(18,2) DEFAULT 0 NOT NULL,
    credit_limit numeric(18,2) DEFAULT 0 NOT NULL,
    notes text,
    status public.party_status DEFAULT 'active'::public.party_status NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT suppliers_credit_limit_check CHECK ((credit_limit >= (0)::numeric)),
    CONSTRAINT suppliers_opening_balance_check CHECK ((opening_balance >= (0)::numeric))
);


--
-- Name: team_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.team_members (
    team_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: teams; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.teams (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    name text NOT NULL,
    description text,
    lead_user_id uuid,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ticket_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ticket_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    ticket_id uuid NOT NULL,
    txn_type public.ticket_txn_type NOT NULL,
    txn_date date DEFAULT CURRENT_DATE NOT NULL,
    from_status public.ticket_status,
    to_status public.ticket_status NOT NULL,
    fare_difference numeric(18,2) DEFAULT 0 NOT NULL,
    airline_penalty numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    agency_service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    customer_charge numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost_delta numeric(18,2) DEFAULT 0 NOT NULL,
    profit_delta numeric(18,2) DEFAULT 0 NOT NULL,
    refundable_amount numeric(18,2) DEFAULT 0 NOT NULL,
    notes text,
    journal_entry_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ticket_transactions_agency_service_charge_check CHECK ((agency_service_charge >= (0)::numeric)),
    CONSTRAINT ticket_transactions_airline_penalty_check CHECK ((airline_penalty >= (0)::numeric)),
    CONSTRAINT ticket_transactions_customer_charge_check CHECK ((customer_charge >= (0)::numeric)),
    CONSTRAINT ticket_transactions_fare_difference_check CHECK ((fare_difference >= (0)::numeric)),
    CONSTRAINT ticket_transactions_refundable_amount_check CHECK ((refundable_amount >= (0)::numeric)),
    CONSTRAINT ticket_transactions_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric))
);


--
-- Name: tickets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    ticket_no text NOT NULL,
    pnr text,
    client_id uuid NOT NULL,
    passenger_id uuid,
    airline_name text,
    origin text,
    destination text,
    trip_type public.trip_type DEFAULT 'oneway'::public.trip_type NOT NULL,
    issue_date date DEFAULT CURRENT_DATE NOT NULL,
    departure_date date,
    return_date date,
    base_fare numeric(18,2) DEFAULT 0 NOT NULL,
    tax numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost numeric(18,2) DEFAULT 0 NOT NULL,
    service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    discount numeric(18,2) DEFAULT 0 NOT NULL,
    selling_price numeric(18,2) DEFAULT 0 NOT NULL,
    profit numeric(18,2) DEFAULT 0 NOT NULL,
    currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    status public.ticket_status DEFAULT 'issued'::public.ticket_status NOT NULL,
    remarks text,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    cabin_class public.cabin_class DEFAULT 'economy'::public.cabin_class NOT NULL,
    airline_iata text,
    gds text,
    supplier_base_fare numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_tax numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    direct_expense numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_id uuid,
    supplier_bill_id uuid,
    airline_id uuid,
    invoice_id uuid,
    booking_id uuid,
    CONSTRAINT tickets_base_fare_check CHECK ((base_fare >= (0)::numeric)),
    CONSTRAINT tickets_direct_expense_check CHECK ((direct_expense >= (0)::numeric)),
    CONSTRAINT tickets_discount_check CHECK ((discount >= (0)::numeric)),
    CONSTRAINT tickets_selling_price_check CHECK ((selling_price >= (0)::numeric)),
    CONSTRAINT tickets_service_charge_check CHECK ((service_charge >= (0)::numeric)),
    CONSTRAINT tickets_supplier_base_fare_check CHECK ((supplier_base_fare >= (0)::numeric)),
    CONSTRAINT tickets_supplier_cost_check CHECK ((supplier_cost >= (0)::numeric)),
    CONSTRAINT tickets_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric)),
    CONSTRAINT tickets_supplier_tax_check CHECK ((supplier_tax >= (0)::numeric)),
    CONSTRAINT tickets_tax_check CHECK ((tax >= (0)::numeric))
);


--
-- Name: v_client_ledger; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_client_ledger WITH (security_invoker='on') AS
 WITH ar AS (
         SELECT l.organization_id,
            l.party_id AS client_id,
            (sum(
                CASE
                    WHEN (a.code = '1400'::text) THEN (l.debit - l.credit)
                    ELSE (0)::numeric
                END))::numeric(18,2) AS due,
            (sum(
                CASE
                    WHEN (a.code = '2300'::text) THEN (l.credit - l.debit)
                    ELSE (0)::numeric
                END))::numeric(18,2) AS credit
           FROM ((public.journal_entry_lines l
             JOIN public.journal_entries e ON (((e.id = l.entry_id) AND (e.status = 'posted'::public.journal_status))))
             JOIN public.accounts a ON ((a.id = l.account_id)))
          WHERE ((l.party_type = 'client'::text) AND (a.code = ANY (ARRAY['1400'::text, '2300'::text])))
          GROUP BY l.organization_id, l.party_id
        ), inv AS (
         SELECT invoices.organization_id,
            invoices.client_id,
            (count(*))::integer AS invoice_count,
            sum(invoices.grand_total) AS invoiced
           FROM public.invoices
          WHERE (invoices.status = 'posted'::public.doc_status)
          GROUP BY invoices.organization_id, invoices.client_id
        ), pay AS (
         SELECT client_payments.organization_id,
            client_payments.client_id,
            (count(*))::integer AS payment_count,
            sum(client_payments.amount) AS received
           FROM public.client_payments
          WHERE (client_payments.status = 'posted'::public.doc_status)
          GROUP BY client_payments.organization_id, client_payments.client_id
        )
 SELECT c.organization_id,
    c.id AS client_id,
    c.client_code,
    c.name,
    c.type,
    c.status,
    c.credit_limit,
    (COALESCE(inv.invoiced, (0)::numeric))::numeric(18,2) AS invoiced,
    COALESCE(inv.invoice_count, 0) AS invoice_count,
    (COALESCE(pay.received, (0)::numeric))::numeric(18,2) AS received,
    COALESCE(pay.payment_count, 0) AS payment_count,
    (COALESCE(ar.credit, (0)::numeric))::numeric(18,2) AS credit,
    (COALESCE(ar.due, (0)::numeric))::numeric(18,2) AS due,
    ((COALESCE(ar.due, (0)::numeric) - COALESCE(ar.credit, (0)::numeric)))::numeric(18,2) AS balance
   FROM (((public.clients c
     LEFT JOIN ar ON (((ar.client_id = c.id) AND (ar.organization_id = c.organization_id))))
     LEFT JOIN inv ON (((inv.client_id = c.id) AND (inv.organization_id = c.organization_id))))
     LEFT JOIN pay ON (((pay.client_id = c.id) AND (pay.organization_id = c.organization_id))));


--
-- Name: v_client_receivables; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_client_receivables WITH (security_invoker='true') AS
 SELECT l.organization_id,
    l.party_id AS client_id,
    (sum((l.debit - l.credit)))::numeric(18,2) AS receivable
   FROM ((public.journal_entry_lines l
     JOIN public.journal_entries e ON (((e.id = l.entry_id) AND (e.status = 'posted'::public.journal_status))))
     JOIN public.accounts a ON ((a.id = l.account_id)))
  WHERE ((l.party_type = 'client'::text) AND (a.code = ANY (ARRAY['1400'::text, '2300'::text])))
  GROUP BY l.organization_id, l.party_id;


--
-- Name: v_client_statement; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_client_statement WITH (security_invoker='on') AS
 SELECT l.organization_id,
    l.party_id AS client_id,
    e.id AS entry_id,
    e.entry_no,
    e.entry_date,
    e.memo,
    e.source_type,
    e.status,
    a.code AS account_code,
    a.name AS account_name,
    l.debit,
    l.credit,
    ((l.debit - l.credit))::numeric(18,2) AS amount
   FROM ((public.journal_entry_lines l
     JOIN public.journal_entries e ON (((e.id = l.entry_id) AND (e.status = ANY (ARRAY['posted'::public.journal_status, 'reversed'::public.journal_status])))))
     JOIN public.accounts a ON ((a.id = l.account_id)))
  WHERE ((l.party_type = 'client'::text) AND (a.code = ANY (ARRAY['1400'::text, '2300'::text])));


--
-- Name: v_invoice_balances; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_invoice_balances WITH (security_invoker='true') AS
 SELECT i.organization_id,
    i.id AS invoice_id,
    i.invoice_no,
    i.client_id,
    i.invoice_date,
    i.due_date,
    i.grand_total,
    i.status,
    i.payment_status,
    (COALESCE(p.paid, (0)::numeric))::numeric(18,2) AS paid,
    ((i.grand_total - COALESCE(p.paid, (0)::numeric)))::numeric(18,2) AS balance
   FROM (public.invoices i
     LEFT JOIN ( SELECT pa.invoice_id,
            sum(pa.amount) AS paid
           FROM (public.payment_allocations pa
             JOIN public.client_payments cp ON (((cp.id = pa.payment_id) AND (cp.status = 'posted'::public.doc_status))))
          GROUP BY pa.invoice_id) p ON ((p.invoice_id = i.id)))
  WHERE (i.status = 'posted'::public.doc_status);


--
-- Name: v_journal_lines; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_journal_lines WITH (security_invoker='true') AS
 SELECT l.id AS line_id,
    l.organization_id,
    l.entry_id,
    e.entry_no,
    e.entry_date,
    e.memo,
    e.source_type,
    e.source_id,
    e.status,
    e.reversed_by_entry_id,
    e.posted_at,
    l.account_id,
    a.code AS account_code,
    a.name AS account_name,
    a.type AS account_type,
    l.debit,
    l.credit,
    l.party_type,
    l.party_id,
    l.memo AS line_memo
   FROM ((public.journal_entry_lines l
     JOIN public.journal_entries e ON ((e.id = l.entry_id)))
     JOIN public.accounts a ON ((a.id = l.account_id)));


--
-- Name: v_supplier_bill_balances; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_supplier_bill_balances WITH (security_invoker='true') AS
 SELECT b.id AS bill_id,
    b.organization_id,
    b.supplier_id,
    b.bill_no,
    b.bill_date,
    b.due_date,
    b.grand_total,
    COALESCE(a.paid, (0)::numeric) AS paid,
    (b.grand_total - COALESCE(a.paid, (0)::numeric)) AS balance,
    b.status,
    b.payment_status
   FROM (public.supplier_bills b
     LEFT JOIN ( SELECT spa.bill_id,
            sum(spa.amount) AS paid
           FROM (public.supplier_payment_allocations spa
             JOIN public.supplier_payments sp ON (((sp.id = spa.payment_id) AND (sp.status = 'posted'::public.doc_status))))
          GROUP BY spa.bill_id) a ON ((a.bill_id = b.id)));


--
-- Name: v_supplier_ledger; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_supplier_ledger WITH (security_invoker='on') AS
 WITH ap AS (
         SELECT l.organization_id,
            l.party_id AS supplier_id,
            (sum(
                CASE
                    WHEN (a.code = '2100'::text) THEN (l.credit - l.debit)
                    ELSE (0)::numeric
                END))::numeric(18,2) AS due,
            (sum(
                CASE
                    WHEN (a.code = '1500'::text) THEN (l.debit - l.credit)
                    ELSE (0)::numeric
                END))::numeric(18,2) AS credit
           FROM ((public.journal_entry_lines l
             JOIN public.journal_entries e ON (((e.id = l.entry_id) AND (e.status = 'posted'::public.journal_status))))
             JOIN public.accounts a ON ((a.id = l.account_id)))
          WHERE ((l.party_type = 'supplier'::text) AND (a.code = ANY (ARRAY['2100'::text, '1500'::text])))
          GROUP BY l.organization_id, l.party_id
        ), bills AS (
         SELECT supplier_bills.organization_id,
            supplier_bills.supplier_id,
            (count(*))::integer AS bill_count,
            sum(supplier_bills.grand_total) AS billed
           FROM public.supplier_bills
          WHERE (supplier_bills.status = 'posted'::public.doc_status)
          GROUP BY supplier_bills.organization_id, supplier_bills.supplier_id
        ), pay AS (
         SELECT supplier_payments.organization_id,
            supplier_payments.supplier_id,
            (count(*))::integer AS payment_count,
            sum(supplier_payments.amount) AS paid
           FROM public.supplier_payments
          WHERE (supplier_payments.status = 'posted'::public.doc_status)
          GROUP BY supplier_payments.organization_id, supplier_payments.supplier_id
        )
 SELECT s.organization_id,
    s.id AS supplier_id,
    s.supplier_code,
    s.name,
    s.type,
    s.status,
    s.credit_limit,
    (COALESCE(bills.billed, (0)::numeric))::numeric(18,2) AS billed,
    COALESCE(bills.bill_count, 0) AS bill_count,
    (COALESCE(pay.paid, (0)::numeric))::numeric(18,2) AS paid,
    COALESCE(pay.payment_count, 0) AS payment_count,
    (COALESCE(ap.credit, (0)::numeric))::numeric(18,2) AS credit,
    (COALESCE(ap.due, (0)::numeric))::numeric(18,2) AS due,
    ((COALESCE(ap.due, (0)::numeric) - COALESCE(ap.credit, (0)::numeric)))::numeric(18,2) AS balance
   FROM (((public.suppliers s
     LEFT JOIN ap ON (((ap.supplier_id = s.id) AND (ap.organization_id = s.organization_id))))
     LEFT JOIN bills ON (((bills.supplier_id = s.id) AND (bills.organization_id = s.organization_id))))
     LEFT JOIN pay ON (((pay.supplier_id = s.id) AND (pay.organization_id = s.organization_id))));


--
-- Name: v_supplier_payables; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_supplier_payables WITH (security_invoker='true') AS
 SELECT s.id AS supplier_id,
    s.organization_id,
    s.name,
    s.supplier_code,
    COALESCE(sum(
        CASE
            WHEN (b.status = 'posted'::public.doc_status) THEN b.balance
            ELSE (0)::numeric
        END), (0)::numeric) AS payable
   FROM (public.suppliers s
     LEFT JOIN public.v_supplier_bill_balances b ON ((b.supplier_id = s.id)))
  GROUP BY s.id, s.organization_id, s.name, s.supplier_code;


--
-- Name: v_supplier_statement; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_supplier_statement WITH (security_invoker='on') AS
 SELECT l.organization_id,
    l.party_id AS supplier_id,
    e.id AS entry_id,
    e.entry_no,
    e.entry_date,
    e.memo,
    e.source_type,
    e.status,
    a.code AS account_code,
    a.name AS account_name,
    l.debit,
    l.credit,
    ((l.credit - l.debit))::numeric(18,2) AS amount
   FROM ((public.journal_entry_lines l
     JOIN public.journal_entries e ON (((e.id = l.entry_id) AND (e.status = ANY (ARRAY['posted'::public.journal_status, 'reversed'::public.journal_status])))))
     JOIN public.accounts a ON ((a.id = l.account_id)))
  WHERE ((l.party_type = 'supplier'::text) AND (a.code = ANY (ARRAY['2100'::text, '1500'::text])));


--
-- Name: v_trial_balance; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_trial_balance WITH (security_invoker='true') AS
 SELECT l.organization_id,
    a.id AS account_id,
    a.code,
    a.name,
    a.type,
    sum(l.debit) AS total_debit,
    sum(l.credit) AS total_credit,
    (sum(l.debit) - sum(l.credit)) AS balance
   FROM ((public.journal_entry_lines l
     JOIN public.accounts a ON ((a.id = l.account_id)))
     JOIN public.journal_entries e ON ((e.id = l.entry_id)))
  WHERE (e.status = ANY (ARRAY['posted'::public.journal_status, 'reversed'::public.journal_status]))
  GROUP BY l.organization_id, a.id, a.code, a.name, a.type;


--
-- Name: visa_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.visa_applications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    application_no text NOT NULL,
    client_id uuid NOT NULL,
    passenger_id uuid,
    supplier_id uuid,
    supplier_bill_id uuid,
    country text NOT NULL,
    visa_type text,
    entry_type text,
    embassy text,
    supplier_ref text,
    applied_date date DEFAULT CURRENT_DATE NOT NULL,
    submitted_date date,
    expected_date date,
    decision_date date,
    visa_number text,
    visa_issue_date date,
    visa_expiry_date date,
    embassy_fee numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost numeric(18,2) DEFAULT 0 NOT NULL,
    service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    discount numeric(18,2) DEFAULT 0 NOT NULL,
    direct_expense numeric(18,2) DEFAULT 0 NOT NULL,
    selling_price numeric(18,2) DEFAULT 0 NOT NULL,
    profit numeric(18,2) DEFAULT 0 NOT NULL,
    currency character(3) DEFAULT 'BDT'::bpchar NOT NULL,
    status public.visa_status DEFAULT 'draft'::public.visa_status NOT NULL,
    remarks text,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    invoice_id uuid,
    CONSTRAINT visa_applications_direct_expense_check CHECK ((direct_expense >= (0)::numeric)),
    CONSTRAINT visa_applications_discount_check CHECK ((discount >= (0)::numeric)),
    CONSTRAINT visa_applications_embassy_fee_check CHECK ((embassy_fee >= (0)::numeric)),
    CONSTRAINT visa_applications_selling_price_check CHECK ((selling_price >= (0)::numeric)),
    CONSTRAINT visa_applications_service_charge_check CHECK ((service_charge >= (0)::numeric)),
    CONSTRAINT visa_applications_supplier_cost_check CHECK ((supplier_cost >= (0)::numeric)),
    CONSTRAINT visa_applications_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric))
);


--
-- Name: v_visa_ledger; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_visa_ledger WITH (security_invoker='true') AS
 SELECT v.organization_id,
    v.id AS application_id,
    v.application_no,
    v.applied_date,
    v.client_id,
    c.name AS client_name,
    v.supplier_id,
    s.name AS supplier_name,
    v.country,
    v.status,
    v.selling_price,
    v.supplier_cost,
    v.service_charge,
    v.discount,
    v.direct_expense,
    v.profit,
    v.supplier_bill_id,
    sb.bill_no AS supplier_bill_no,
    sb.status AS supplier_bill_status,
    sb.payment_status AS supplier_payment_status,
    v.invoice_id,
    inv.invoice_no,
    inv.status AS invoice_status,
    inv.payment_status AS client_payment_status,
    (COALESCE(ib.paid, (0)::numeric))::numeric(18,2) AS client_paid,
    (
        CASE
            WHEN (inv.id IS NULL) THEN (0)::numeric
            ELSE COALESCE(ib.balance, (0)::numeric)
        END)::numeric(18,2) AS client_due
   FROM (((((public.visa_applications v
     JOIN public.clients c ON ((c.id = v.client_id)))
     LEFT JOIN public.suppliers s ON ((s.id = v.supplier_id)))
     LEFT JOIN public.supplier_bills sb ON ((sb.id = v.supplier_bill_id)))
     LEFT JOIN public.invoices inv ON ((inv.id = v.invoice_id)))
     LEFT JOIN public.v_invoice_balances ib ON ((ib.invoice_id = inv.id)));


--
-- Name: visa_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.visa_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    application_id uuid NOT NULL,
    txn_type public.visa_txn_type NOT NULL,
    txn_date date DEFAULT CURRENT_DATE NOT NULL,
    from_status public.visa_status,
    to_status public.visa_status NOT NULL,
    penalty numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_fee numeric(18,2) DEFAULT 0 NOT NULL,
    agency_service_charge numeric(18,2) DEFAULT 0 NOT NULL,
    customer_charge numeric(18,2) DEFAULT 0 NOT NULL,
    refundable_amount numeric(18,2) DEFAULT 0 NOT NULL,
    supplier_cost_delta numeric(18,2) DEFAULT 0 NOT NULL,
    profit_delta numeric(18,2) DEFAULT 0 NOT NULL,
    notes text,
    journal_entry_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT visa_transactions_agency_service_charge_check CHECK ((agency_service_charge >= (0)::numeric)),
    CONSTRAINT visa_transactions_customer_charge_check CHECK ((customer_charge >= (0)::numeric)),
    CONSTRAINT visa_transactions_penalty_check CHECK ((penalty >= (0)::numeric)),
    CONSTRAINT visa_transactions_refundable_amount_check CHECK ((refundable_amount >= (0)::numeric)),
    CONSTRAINT visa_transactions_supplier_fee_check CHECK ((supplier_fee >= (0)::numeric))
);


--
-- Name: webhooks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhooks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name text NOT NULL,
    target_url text NOT NULL,
    events text[] DEFAULT '{}'::text[] NOT NULL,
    secret text DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    last_delivery_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: account_mappings account_mappings_organization_id_mapping_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_mappings
    ADD CONSTRAINT account_mappings_organization_id_mapping_key_key UNIQUE (organization_id, mapping_key);


--
-- Name: account_mappings account_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_mappings
    ADD CONSTRAINT account_mappings_pkey PRIMARY KEY (id);


--
-- Name: accounts accounts_organization_id_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_organization_id_code_key UNIQUE (organization_id, code);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- Name: airline_fares airline_fares_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airline_fares
    ADD CONSTRAINT airline_fares_pkey PRIMARY KEY (id);


--
-- Name: airlines airlines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_pkey PRIMARY KEY (id);


--
-- Name: api_keys api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: booking_transactions booking_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_transactions
    ADD CONSTRAINT booking_transactions_pkey PRIMARY KEY (id);


--
-- Name: bookings bookings_organization_id_booking_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_organization_id_booking_no_key UNIQUE (organization_id, booking_no);


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);


--
-- Name: branches branches_organization_id_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_organization_id_code_key UNIQUE (organization_id, code);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: client_payments client_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_pkey PRIMARY KEY (id);


--
-- Name: clients clients_organization_id_client_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_organization_id_client_code_key UNIQUE (organization_id, client_code);


--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);


--
-- Name: document_sequences document_sequences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_sequences
    ADD CONSTRAINT document_sequences_pkey PRIMARY KEY (organization_id, doc_type, period);


--
-- Name: financial_accounts financial_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.financial_accounts
    ADD CONSTRAINT financial_accounts_pkey PRIMARY KEY (id);


--
-- Name: integrations integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_pkey PRIMARY KEY (id);


--
-- Name: invoice_items invoice_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: journal_entries journal_entries_organization_id_entry_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_organization_id_entry_no_key UNIQUE (organization_id, entry_no);


--
-- Name: journal_entries journal_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_pkey PRIMARY KEY (id);


--
-- Name: journal_entry_lines journal_entry_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entry_lines
    ADD CONSTRAINT journal_entry_lines_pkey PRIMARY KEY (id);


--
-- Name: marketing_leads marketing_leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_leads
    ADD CONSTRAINT marketing_leads_pkey PRIMARY KEY (id);


--
-- Name: marketing_webhook_events marketing_webhook_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_webhook_events
    ADD CONSTRAINT marketing_webhook_events_pkey PRIMARY KEY (id);


--
-- Name: org_members org_members_organization_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.org_members
    ADD CONSTRAINT org_members_organization_id_user_id_key UNIQUE (organization_id, user_id);


--
-- Name: org_members org_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.org_members
    ADD CONSTRAINT org_members_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: package_transactions package_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.package_transactions
    ADD CONSTRAINT package_transactions_pkey PRIMARY KEY (id);


--
-- Name: packages packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_pkey PRIMARY KEY (id);


--
-- Name: passengers passengers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.passengers
    ADD CONSTRAINT passengers_pkey PRIMARY KEY (id);


--
-- Name: payment_allocations payment_allocations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_allocations
    ADD CONSTRAINT payment_allocations_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (code);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_code);


--
-- Name: roles roles_organization_id_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_organization_id_slug_key UNIQUE (organization_id, slug);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: supplier_bill_items supplier_bill_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bill_items
    ADD CONSTRAINT supplier_bill_items_pkey PRIMARY KEY (id);


--
-- Name: supplier_bills supplier_bills_organization_id_bill_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_organization_id_bill_no_key UNIQUE (organization_id, bill_no);


--
-- Name: supplier_bills supplier_bills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_pkey PRIMARY KEY (id);


--
-- Name: supplier_payment_allocations supplier_payment_allocations_payment_id_bill_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payment_allocations
    ADD CONSTRAINT supplier_payment_allocations_payment_id_bill_id_key UNIQUE (payment_id, bill_id);


--
-- Name: supplier_payment_allocations supplier_payment_allocations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payment_allocations
    ADD CONSTRAINT supplier_payment_allocations_pkey PRIMARY KEY (id);


--
-- Name: supplier_payments supplier_payments_organization_id_payment_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_organization_id_payment_no_key UNIQUE (organization_id, payment_no);


--
-- Name: supplier_payments supplier_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_pkey PRIMARY KEY (id);


--
-- Name: suppliers suppliers_organization_id_supplier_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_organization_id_supplier_code_key UNIQUE (organization_id, supplier_code);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);


--
-- Name: team_members team_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_pkey PRIMARY KEY (team_id, user_id);


--
-- Name: teams teams_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_pkey PRIMARY KEY (id);


--
-- Name: ticket_transactions ticket_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_transactions
    ADD CONSTRAINT ticket_transactions_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_organization_id_ticket_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_organization_id_ticket_no_key UNIQUE (organization_id, ticket_no);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: visa_applications visa_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_pkey PRIMARY KEY (id);


--
-- Name: visa_transactions visa_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_transactions
    ADD CONSTRAINT visa_transactions_pkey PRIMARY KEY (id);


--
-- Name: webhooks webhooks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks
    ADD CONSTRAINT webhooks_pkey PRIMARY KEY (id);


--
-- Name: airline_fares_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX airline_fares_key ON public.airline_fares USING btree (organization_id, airline_id, upper(origin), upper(destination), cabin_class, trip_type);


--
-- Name: airline_fares_org_airline_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX airline_fares_org_airline_idx ON public.airline_fares USING btree (organization_id, airline_id);


--
-- Name: airlines_org_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX airlines_org_active_idx ON public.airlines USING btree (organization_id, is_active);


--
-- Name: airlines_org_iata_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX airlines_org_iata_key ON public.airlines USING btree (organization_id, upper(iata_code)) WHERE (iata_code IS NOT NULL);


--
-- Name: airlines_org_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX airlines_org_name_key ON public.airlines USING btree (organization_id, lower(name));


--
-- Name: audit_logs_organization_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_logs_organization_id_created_at_idx ON public.audit_logs USING btree (organization_id, created_at DESC);


--
-- Name: booking_txn_booking_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX booking_txn_booking_idx ON public.booking_transactions USING btree (booking_id, created_at);


--
-- Name: bookings_client_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bookings_client_idx ON public.bookings USING btree (client_id);


--
-- Name: bookings_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bookings_org_status_idx ON public.bookings USING btree (organization_id, status);


--
-- Name: client_payments_org_client_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX client_payments_org_client_idx ON public.client_payments USING btree (organization_id, client_id);


--
-- Name: client_payments_org_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX client_payments_org_date_idx ON public.client_payments USING btree (organization_id, received_at);


--
-- Name: client_payments_org_no_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX client_payments_org_no_idx ON public.client_payments USING btree (organization_id, payment_no);


--
-- Name: clients_organization_id_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX clients_organization_id_name_idx ON public.clients USING btree (organization_id, name);


--
-- Name: clients_organization_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX clients_organization_id_status_idx ON public.clients USING btree (organization_id, status);


--
-- Name: integrations_org_provider_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX integrations_org_provider_key ON public.integrations USING btree (organization_id, provider);


--
-- Name: invoice_items_invoice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invoice_items_invoice_idx ON public.invoice_items USING btree (invoice_id);


--
-- Name: invoice_items_ref_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX invoice_items_ref_idx ON public.invoice_items USING btree (organization_id, ref_table, ref_id) WHERE (ref_id IS NOT NULL);


--
-- Name: invoices_org_client_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invoices_org_client_idx ON public.invoices USING btree (organization_id, client_id);


--
-- Name: invoices_org_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invoices_org_date_idx ON public.invoices USING btree (organization_id, invoice_date);


--
-- Name: invoices_org_no_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX invoices_org_no_idx ON public.invoices USING btree (organization_id, invoice_no);


--
-- Name: invoices_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX invoices_org_status_idx ON public.invoices USING btree (organization_id, status, payment_status);


--
-- Name: journal_entries_organization_id_entry_date_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journal_entries_organization_id_entry_date_status_idx ON public.journal_entries USING btree (organization_id, entry_date, status);


--
-- Name: journal_entry_lines_account_id_entry_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journal_entry_lines_account_id_entry_id_idx ON public.journal_entry_lines USING btree (account_id, entry_id);


--
-- Name: journal_entry_lines_party_type_party_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journal_entry_lines_party_type_party_id_idx ON public.journal_entry_lines USING btree (party_type, party_id);


--
-- Name: marketing_leads_external_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX marketing_leads_external_key ON public.marketing_leads USING btree (organization_id, source, external_id) WHERE (external_id IS NOT NULL);


--
-- Name: marketing_leads_org_received; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX marketing_leads_org_received ON public.marketing_leads USING btree (organization_id, received_at DESC);


--
-- Name: marketing_webhook_events_delivery; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX marketing_webhook_events_delivery ON public.marketing_webhook_events USING btree (provider, delivery_id) WHERE (delivery_id IS NOT NULL);


--
-- Name: org_members_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX org_members_user_id_idx ON public.org_members USING btree (user_id) WHERE is_active;


--
-- Name: package_txn_pkg_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX package_txn_pkg_idx ON public.package_transactions USING btree (package_id, created_at);


--
-- Name: packages_org_client_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX packages_org_client_idx ON public.packages USING btree (organization_id, client_id);


--
-- Name: packages_org_invoice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX packages_org_invoice_idx ON public.packages USING btree (organization_id, invoice_id);


--
-- Name: packages_org_no_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX packages_org_no_idx ON public.packages USING btree (organization_id, booking_no);


--
-- Name: packages_org_start_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX packages_org_start_idx ON public.packages USING btree (organization_id, start_date);


--
-- Name: packages_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX packages_org_status_idx ON public.packages USING btree (organization_id, status);


--
-- Name: packages_org_supplier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX packages_org_supplier_idx ON public.packages USING btree (organization_id, supplier_id);


--
-- Name: passengers_organization_id_client_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX passengers_organization_id_client_id_idx ON public.passengers USING btree (organization_id, client_id);


--
-- Name: passengers_organization_id_passport_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX passengers_organization_id_passport_expiry_idx ON public.passengers USING btree (organization_id, passport_expiry);


--
-- Name: payment_allocations_invoice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payment_allocations_invoice_idx ON public.payment_allocations USING btree (invoice_id);


--
-- Name: payment_allocations_payment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payment_allocations_payment_idx ON public.payment_allocations USING btree (payment_id);


--
-- Name: supplier_bill_items_bill_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_bill_items_bill_idx ON public.supplier_bill_items USING btree (bill_id);


--
-- Name: supplier_bill_items_ref_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX supplier_bill_items_ref_unique ON public.supplier_bill_items USING btree (organization_id, ref_table, ref_id) WHERE ((ref_table IS NOT NULL) AND (ref_id IS NOT NULL));


--
-- Name: supplier_bills_org_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_bills_org_date_idx ON public.supplier_bills USING btree (organization_id, bill_date DESC);


--
-- Name: supplier_bills_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_bills_org_status_idx ON public.supplier_bills USING btree (organization_id, status, due_date);


--
-- Name: supplier_bills_org_supplier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_bills_org_supplier_idx ON public.supplier_bills USING btree (organization_id, supplier_id);


--
-- Name: supplier_payment_allocations_bill_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_payment_allocations_bill_idx ON public.supplier_payment_allocations USING btree (bill_id);


--
-- Name: supplier_payments_org_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_payments_org_date_idx ON public.supplier_payments USING btree (organization_id, paid_at DESC);


--
-- Name: supplier_payments_org_supplier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX supplier_payments_org_supplier_idx ON public.supplier_payments USING btree (organization_id, supplier_id);


--
-- Name: suppliers_org_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suppliers_org_name_idx ON public.suppliers USING btree (organization_id, name);


--
-- Name: suppliers_org_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX suppliers_org_type_idx ON public.suppliers USING btree (organization_id, type);


--
-- Name: teams_org_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX teams_org_name_key ON public.teams USING btree (organization_id, lower(name));


--
-- Name: ticket_transactions_org_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ticket_transactions_org_idx ON public.ticket_transactions USING btree (organization_id, txn_date DESC);


--
-- Name: ticket_transactions_ticket_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ticket_transactions_ticket_idx ON public.ticket_transactions USING btree (ticket_id, created_at DESC);


--
-- Name: tickets_booking_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_booking_idx ON public.tickets USING btree (booking_id);


--
-- Name: tickets_org_airline_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_airline_idx ON public.tickets USING btree (organization_id, airline_id);


--
-- Name: tickets_org_departure_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_departure_idx ON public.tickets USING btree (organization_id, departure_date);


--
-- Name: tickets_org_invoice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_invoice_idx ON public.tickets USING btree (organization_id, invoice_id);


--
-- Name: tickets_org_pnr_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_pnr_idx ON public.tickets USING btree (organization_id, pnr);


--
-- Name: tickets_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_status_idx ON public.tickets USING btree (organization_id, status);


--
-- Name: tickets_org_supplier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_org_supplier_idx ON public.tickets USING btree (organization_id, supplier_id);


--
-- Name: tickets_organization_id_client_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_organization_id_client_id_idx ON public.tickets USING btree (organization_id, client_id);


--
-- Name: tickets_organization_id_issue_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tickets_organization_id_issue_date_idx ON public.tickets USING btree (organization_id, issue_date DESC);


--
-- Name: visa_applications_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_applications_expiry_idx ON public.visa_applications USING btree (organization_id, visa_expiry_date);


--
-- Name: visa_applications_org_applied_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_applications_org_applied_idx ON public.visa_applications USING btree (organization_id, applied_date);


--
-- Name: visa_applications_org_client_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_applications_org_client_idx ON public.visa_applications USING btree (organization_id, client_id);


--
-- Name: visa_applications_org_no_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX visa_applications_org_no_idx ON public.visa_applications USING btree (organization_id, application_no);


--
-- Name: visa_applications_org_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_applications_org_status_idx ON public.visa_applications USING btree (organization_id, status);


--
-- Name: visa_applications_org_supplier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_applications_org_supplier_idx ON public.visa_applications USING btree (organization_id, supplier_id);


--
-- Name: visa_org_invoice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_org_invoice_idx ON public.visa_applications USING btree (organization_id, invoice_id);


--
-- Name: visa_transactions_app_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX visa_transactions_app_idx ON public.visa_transactions USING btree (application_id, created_at);


--
-- Name: airline_fares airline_fares_org_check; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER airline_fares_org_check BEFORE INSERT OR UPDATE ON public.airline_fares FOR EACH ROW EXECUTE FUNCTION public.airline_fare_org_guard();


--
-- Name: airline_fares airline_fares_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER airline_fares_touch BEFORE UPDATE ON public.airline_fares FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: airlines airlines_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER airlines_touch BEFORE UPDATE ON public.airlines FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: bookings bookings_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER bookings_touch BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: clients clients_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER clients_touch BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: invoices invoices_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER invoices_touch BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: marketing_leads marketing_leads_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER marketing_leads_updated_at BEFORE UPDATE ON public.marketing_leads FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: packages packages_derive_biu; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER packages_derive_biu BEFORE INSERT OR UPDATE ON public.packages FOR EACH ROW EXECUTE FUNCTION public.packages_derive();


--
-- Name: packages packages_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER packages_touch BEFORE UPDATE ON public.packages FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: passengers passengers_org_check; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER passengers_org_check BEFORE INSERT OR UPDATE ON public.passengers FOR EACH ROW EXECUTE FUNCTION public.passenger_client_same_org();


--
-- Name: suppliers suppliers_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER suppliers_touch BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: tickets tickets_derive_biu; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER tickets_derive_biu BEFORE INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.tickets_derive();


--
-- Name: account_mappings touch_account_mappings; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER touch_account_mappings BEFORE UPDATE ON public.account_mappings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: visa_applications visa_derive_biu; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER visa_derive_biu BEFORE INSERT OR UPDATE ON public.visa_applications FOR EACH ROW EXECUTE FUNCTION public.visa_derive();


--
-- Name: account_mappings account_mappings_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_mappings
    ADD CONSTRAINT account_mappings_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id);


--
-- Name: account_mappings account_mappings_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_mappings
    ADD CONSTRAINT account_mappings_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: accounts accounts_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: accounts accounts_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.accounts(id) ON DELETE SET NULL;


--
-- Name: airline_fares airline_fares_airline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airline_fares
    ADD CONSTRAINT airline_fares_airline_id_fkey FOREIGN KEY (airline_id) REFERENCES public.airlines(id) ON DELETE CASCADE;


--
-- Name: airline_fares airline_fares_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airline_fares
    ADD CONSTRAINT airline_fares_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: airlines airlines_default_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_default_supplier_id_fkey FOREIGN KEY (default_supplier_id) REFERENCES public.suppliers(id) ON DELETE SET NULL;


--
-- Name: airlines airlines_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: api_keys api_keys_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: api_keys api_keys_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: audit_logs audit_logs_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: booking_transactions booking_transactions_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_transactions
    ADD CONSTRAINT booking_transactions_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id);


--
-- Name: booking_transactions booking_transactions_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_transactions
    ADD CONSTRAINT booking_transactions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: bookings bookings_airline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_airline_id_fkey FOREIGN KEY (airline_id) REFERENCES public.airlines(id);


--
-- Name: bookings bookings_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: bookings bookings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id);


--
-- Name: bookings bookings_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: bookings bookings_passenger_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES public.passengers(id);


--
-- Name: branches branches_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: client_payments client_payments_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: client_payments client_payments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: client_payments client_payments_financial_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_financial_account_id_fkey FOREIGN KEY (financial_account_id) REFERENCES public.financial_accounts(id) ON DELETE RESTRICT;


--
-- Name: client_payments client_payments_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL;


--
-- Name: client_payments client_payments_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_payments
    ADD CONSTRAINT client_payments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: clients clients_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: clients clients_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: document_sequences document_sequences_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.document_sequences
    ADD CONSTRAINT document_sequences_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: financial_accounts financial_accounts_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.financial_accounts
    ADD CONSTRAINT financial_accounts_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE RESTRICT;


--
-- Name: financial_accounts financial_accounts_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.financial_accounts
    ADD CONSTRAINT financial_accounts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: integrations integrations_connected_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_connected_by_fkey FOREIGN KEY (connected_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: integrations integrations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: invoice_items invoice_items_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE;


--
-- Name: invoice_items invoice_items_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: invoices invoices_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: invoices invoices_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: invoices invoices_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL;


--
-- Name: invoices invoices_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: invoices invoices_reversal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_reversal_entry_id_fkey FOREIGN KEY (reversal_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL;


--
-- Name: journal_entries journal_entries_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: journal_entries journal_entries_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: journal_entries journal_entries_reversed_by_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_reversed_by_entry_id_fkey FOREIGN KEY (reversed_by_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL;


--
-- Name: journal_entry_lines journal_entry_lines_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entry_lines
    ADD CONSTRAINT journal_entry_lines_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE RESTRICT;


--
-- Name: journal_entry_lines journal_entry_lines_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entry_lines
    ADD CONSTRAINT journal_entry_lines_entry_id_fkey FOREIGN KEY (entry_id) REFERENCES public.journal_entries(id) ON DELETE CASCADE;


--
-- Name: journal_entry_lines journal_entry_lines_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journal_entry_lines
    ADD CONSTRAINT journal_entry_lines_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: marketing_leads marketing_leads_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_leads
    ADD CONSTRAINT marketing_leads_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: marketing_leads marketing_leads_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_leads
    ADD CONSTRAINT marketing_leads_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL;


--
-- Name: marketing_leads marketing_leads_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_leads
    ADD CONSTRAINT marketing_leads_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: marketing_webhook_events marketing_webhook_events_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketing_webhook_events
    ADD CONSTRAINT marketing_webhook_events_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE SET NULL;


--
-- Name: org_members org_members_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.org_members
    ADD CONSTRAINT org_members_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: org_members org_members_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.org_members
    ADD CONSTRAINT org_members_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: org_members org_members_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.org_members
    ADD CONSTRAINT org_members_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE RESTRICT;


--
-- Name: package_transactions package_transactions_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.package_transactions
    ADD CONSTRAINT package_transactions_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL;


--
-- Name: package_transactions package_transactions_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.package_transactions
    ADD CONSTRAINT package_transactions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: package_transactions package_transactions_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.package_transactions
    ADD CONSTRAINT package_transactions_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.packages(id) ON DELETE RESTRICT;


--
-- Name: packages packages_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: packages packages_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: packages packages_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE SET NULL;


--
-- Name: packages packages_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: packages packages_passenger_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES public.passengers(id) ON DELETE SET NULL;


--
-- Name: packages packages_supplier_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_supplier_bill_id_fkey FOREIGN KEY (supplier_bill_id) REFERENCES public.supplier_bills(id) ON DELETE SET NULL;


--
-- Name: packages packages_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packages
    ADD CONSTRAINT packages_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE RESTRICT;


--
-- Name: passengers passengers_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.passengers
    ADD CONSTRAINT passengers_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: passengers passengers_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.passengers
    ADD CONSTRAINT passengers_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: payment_allocations payment_allocations_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_allocations
    ADD CONSTRAINT payment_allocations_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE RESTRICT;


--
-- Name: payment_allocations payment_allocations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_allocations
    ADD CONSTRAINT payment_allocations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE RESTRICT;


--
-- Name: payment_allocations payment_allocations_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_allocations
    ADD CONSTRAINT payment_allocations_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.client_payments(id) ON DELETE RESTRICT;


--
-- Name: role_permissions role_permissions_permission_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_permission_code_fkey FOREIGN KEY (permission_code) REFERENCES public.permissions(code) ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;


--
-- Name: roles roles_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: supplier_bill_items supplier_bill_items_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bill_items
    ADD CONSTRAINT supplier_bill_items_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.supplier_bills(id) ON DELETE CASCADE;


--
-- Name: supplier_bill_items supplier_bill_items_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bill_items
    ADD CONSTRAINT supplier_bill_items_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: supplier_bills supplier_bills_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: supplier_bills supplier_bills_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id);


--
-- Name: supplier_bills supplier_bills_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: supplier_bills supplier_bills_reversal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_reversal_entry_id_fkey FOREIGN KEY (reversal_entry_id) REFERENCES public.journal_entries(id);


--
-- Name: supplier_bills supplier_bills_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_bills
    ADD CONSTRAINT supplier_bills_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE RESTRICT;


--
-- Name: supplier_payment_allocations supplier_payment_allocations_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payment_allocations
    ADD CONSTRAINT supplier_payment_allocations_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.supplier_bills(id) ON DELETE RESTRICT;


--
-- Name: supplier_payment_allocations supplier_payment_allocations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payment_allocations
    ADD CONSTRAINT supplier_payment_allocations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: supplier_payment_allocations supplier_payment_allocations_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payment_allocations
    ADD CONSTRAINT supplier_payment_allocations_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.supplier_payments(id) ON DELETE RESTRICT;


--
-- Name: supplier_payments supplier_payments_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: supplier_payments supplier_payments_financial_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_financial_account_id_fkey FOREIGN KEY (financial_account_id) REFERENCES public.financial_accounts(id);


--
-- Name: supplier_payments supplier_payments_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id);


--
-- Name: supplier_payments supplier_payments_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: supplier_payments supplier_payments_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE RESTRICT;


--
-- Name: suppliers suppliers_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id);


--
-- Name: suppliers suppliers_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: team_members team_members_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;


--
-- Name: team_members team_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: teams teams_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: teams teams_lead_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_lead_user_id_fkey FOREIGN KEY (lead_user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: teams teams_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: ticket_transactions ticket_transactions_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_transactions
    ADD CONSTRAINT ticket_transactions_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id);


--
-- Name: ticket_transactions ticket_transactions_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_transactions
    ADD CONSTRAINT ticket_transactions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: ticket_transactions ticket_transactions_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ticket_transactions
    ADD CONSTRAINT ticket_transactions_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE RESTRICT;


--
-- Name: tickets tickets_airline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_airline_id_fkey FOREIGN KEY (airline_id) REFERENCES public.airlines(id) ON DELETE RESTRICT;


--
-- Name: tickets tickets_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE SET NULL;


--
-- Name: tickets tickets_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: tickets tickets_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: tickets tickets_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE SET NULL;


--
-- Name: tickets tickets_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: tickets tickets_passenger_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES public.passengers(id) ON DELETE SET NULL;


--
-- Name: tickets tickets_supplier_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_supplier_bill_id_fkey FOREIGN KEY (supplier_bill_id) REFERENCES public.supplier_bills(id);


--
-- Name: tickets tickets_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE RESTRICT;


--
-- Name: visa_applications visa_applications_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: visa_applications visa_applications_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;


--
-- Name: visa_applications visa_applications_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE SET NULL;


--
-- Name: visa_applications visa_applications_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: visa_applications visa_applications_passenger_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES public.passengers(id) ON DELETE SET NULL;


--
-- Name: visa_applications visa_applications_supplier_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_supplier_bill_id_fkey FOREIGN KEY (supplier_bill_id) REFERENCES public.supplier_bills(id) ON DELETE SET NULL;


--
-- Name: visa_applications visa_applications_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_applications
    ADD CONSTRAINT visa_applications_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id) ON DELETE SET NULL;


--
-- Name: visa_transactions visa_transactions_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_transactions
    ADD CONSTRAINT visa_transactions_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.visa_applications(id) ON DELETE RESTRICT;


--
-- Name: visa_transactions visa_transactions_journal_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_transactions
    ADD CONSTRAINT visa_transactions_journal_entry_id_fkey FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id);


--
-- Name: visa_transactions visa_transactions_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.visa_transactions
    ADD CONSTRAINT visa_transactions_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: webhooks webhooks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks
    ADD CONSTRAINT webhooks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: webhooks webhooks_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhooks
    ADD CONSTRAINT webhooks_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: marketing_leads Client managers delete leads; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Client managers delete leads" ON public.marketing_leads FOR DELETE TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text)));


--
-- Name: marketing_leads Client managers insert leads; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Client managers insert leads" ON public.marketing_leads FOR INSERT TO authenticated WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text)));


--
-- Name: marketing_leads Client managers update leads; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Client managers update leads" ON public.marketing_leads FOR UPDATE TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text))) WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text)));


--
-- Name: marketing_leads Members read leads; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Members read leads" ON public.marketing_leads FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: account_mappings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.account_mappings ENABLE ROW LEVEL SECURITY;

--
-- Name: accounts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

--
-- Name: airline_fares airline fares insertable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airline fares insertable in org" ON public.airline_fares FOR INSERT TO authenticated WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text)));


--
-- Name: airline_fares airline fares updatable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airline fares updatable in org" ON public.airline_fares FOR UPDATE TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text))) WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text)));


--
-- Name: airline_fares airline fares viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airline fares viewable in org" ON public.airline_fares FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: airline_fares; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.airline_fares ENABLE ROW LEVEL SECURITY;

--
-- Name: airlines; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.airlines ENABLE ROW LEVEL SECURITY;

--
-- Name: airlines airlines insertable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airlines insertable in org" ON public.airlines FOR INSERT TO authenticated WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text)));


--
-- Name: airlines airlines updatable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airlines updatable in org" ON public.airlines FOR UPDATE TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text))) WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.manage'::text)));


--
-- Name: airlines airlines viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "airlines viewable in org" ON public.airlines FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: payment_allocations allocations readable by members with payment.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "allocations readable by members with payment.view" ON public.payment_allocations FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'payment.view'::text)));


--
-- Name: api_keys; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

--
-- Name: audit_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: audit_logs auditors read logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "auditors read logs" ON public.audit_logs FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'audit.view'::text)));


--
-- Name: supplier_bill_items bill items viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "bill items viewable in org" ON public.supplier_bill_items FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: supplier_bills bills viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "bills viewable in org" ON public.supplier_bills FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: booking_transactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.booking_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: bookings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

--
-- Name: branches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

--
-- Name: client_payments client payments readable by members with payment.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "client payments readable by members with payment.view" ON public.client_payments FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'payment.view'::text)));


--
-- Name: client_payments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_payments ENABLE ROW LEVEL SECURITY;

--
-- Name: clients; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

--
-- Name: document_sequences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;

--
-- Name: financial_accounts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;

--
-- Name: integrations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;

--
-- Name: invoice_items invoice items readable by members with invoice.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "invoice items readable by members with invoice.view" ON public.invoice_items FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'invoice.view'::text)));


--
-- Name: invoice_items; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

--
-- Name: invoices; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

--
-- Name: invoices invoices readable by members with invoice.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "invoices readable by members with invoice.view" ON public.invoices FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'invoice.view'::text)));


--
-- Name: journal_entries; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

--
-- Name: journal_entry_lines; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.journal_entry_lines ENABLE ROW LEVEL SECURITY;

--
-- Name: branches managers update branches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "managers update branches" ON public.branches FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: branches managers write branches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "managers write branches" ON public.branches FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: marketing_leads; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;

--
-- Name: marketing_webhook_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.marketing_webhook_events ENABLE ROW LEVEL SECURITY;

--
-- Name: passengers members create passengers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members create passengers" ON public.passengers FOR INSERT TO authenticated WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.create'::text)));


--
-- Name: account_mappings members read account mappings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read account mappings" ON public.account_mappings FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: accounts members read accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read accounts" ON public.accounts FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'accounting.view'::text)));


--
-- Name: booking_transactions members read booking history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read booking history" ON public.booking_transactions FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'ticket.view'::text)));


--
-- Name: bookings members read bookings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read bookings" ON public.bookings FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'ticket.view'::text)));


--
-- Name: branches members read branches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read branches" ON public.branches FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: clients members read clients; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read clients" ON public.clients FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.view'::text)));


--
-- Name: profiles members read co-member profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read co-member profiles" ON public.profiles FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.org_members m
  WHERE ((m.user_id = profiles.id) AND (m.organization_id IN ( SELECT public.current_org_ids() AS current_org_ids))))));


--
-- Name: financial_accounts members read financial accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read financial accounts" ON public.financial_accounts FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'accounting.view'::text)));


--
-- Name: integrations members read integrations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read integrations" ON public.integrations FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: journal_entry_lines members read journal lines; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read journal lines" ON public.journal_entry_lines FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'accounting.view'::text)));


--
-- Name: journal_entries members read journals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read journals" ON public.journal_entries FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'accounting.view'::text)));


--
-- Name: org_members members read members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read members" ON public.org_members FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: organizations members read own orgs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read own orgs" ON public.organizations FOR SELECT TO authenticated USING ((id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: passengers members read passengers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read passengers" ON public.passengers FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.view'::text)));


--
-- Name: role_permissions members read role permissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read role permissions" ON public.role_permissions FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.roles r
  WHERE ((r.id = role_permissions.role_id) AND (r.organization_id IN ( SELECT public.current_org_ids() AS current_org_ids))))));


--
-- Name: roles members read roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read roles" ON public.roles FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: document_sequences members read sequences; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read sequences" ON public.document_sequences FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: team_members members read team members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read team members" ON public.team_members FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.teams t
  WHERE ((t.id = team_members.team_id) AND (t.organization_id IN ( SELECT public.current_org_ids() AS current_org_ids))))));


--
-- Name: teams members read teams; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read teams" ON public.teams FOR SELECT TO authenticated USING ((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)));


--
-- Name: tickets members read tickets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read tickets" ON public.tickets FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'ticket.view'::text)));


--
-- Name: passengers members update passengers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members update passengers" ON public.passengers FOR UPDATE TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text))) WITH CHECK (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'client.update'::text)));


--
-- Name: org_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.org_members ENABLE ROW LEVEL SECURITY;

--
-- Name: organizations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles own profile insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((id = auth.uid()));


--
-- Name: profiles own profile read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING ((id = auth.uid()));


--
-- Name: profiles own profile update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING ((id = auth.uid())) WITH CHECK ((id = auth.uid()));


--
-- Name: package_transactions package history readable by members with package.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "package history readable by members with package.view" ON public.package_transactions FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'package.view'::text)));


--
-- Name: package_transactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.package_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: packages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;

--
-- Name: packages packages readable by members with package.view; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "packages readable by members with package.view" ON public.packages FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'package.view'::text)));


--
-- Name: passengers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.passengers ENABLE ROW LEVEL SECURITY;

--
-- Name: payment_allocations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;

--
-- Name: permissions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: permissions read permissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "read permissions" ON public.permissions FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.current_org_ids() current_org_ids(current_org_ids))));


--
-- Name: role_permissions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

--
-- Name: roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

--
-- Name: webhooks settings managers delete webhooks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers delete webhooks" ON public.webhooks FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: api_keys settings managers read api keys; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers read api keys" ON public.api_keys FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: webhooks settings managers read webhooks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers read webhooks" ON public.webhooks FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: api_keys settings managers revoke api keys; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers revoke api keys" ON public.api_keys FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: integrations settings managers update integrations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers update integrations" ON public.integrations FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: organizations settings managers update org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers update org" ON public.organizations FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), id, 'settings.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), id, 'settings.manage'::text));


--
-- Name: webhooks settings managers update webhooks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers update webhooks" ON public.webhooks FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: integrations settings managers write integrations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers write integrations" ON public.integrations FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: webhooks settings managers write webhooks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "settings managers write webhooks" ON public.webhooks FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'settings.manage'::text));


--
-- Name: supplier_payment_allocations supplier allocations viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "supplier allocations viewable in org" ON public.supplier_payment_allocations FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: supplier_payments supplier payments viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "supplier payments viewable in org" ON public.supplier_payments FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: supplier_bill_items; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.supplier_bill_items ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_bills; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.supplier_bills ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_payment_allocations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.supplier_payment_allocations ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_payments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.supplier_payments ENABLE ROW LEVEL SECURITY;

--
-- Name: suppliers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

--
-- Name: suppliers suppliers viewable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "suppliers viewable in org" ON public.suppliers FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'supplier.view'::text)));


--
-- Name: team_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

--
-- Name: teams; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

--
-- Name: ticket_transactions ticket txns readable in org; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "ticket txns readable in org" ON public.ticket_transactions FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'ticket.view'::text)));


--
-- Name: ticket_transactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ticket_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: tickets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

--
-- Name: org_members user managers add members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers add members" ON public.org_members FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: team_members user managers add team members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers add team members" ON public.team_members FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.teams t
  WHERE ((t.id = team_members.team_id) AND public.has_permission(auth.uid(), t.organization_id, 'user.manage'::text)))));


--
-- Name: roles user managers delete roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers delete roles" ON public.roles FOR DELETE TO authenticated USING ((public.has_permission(auth.uid(), organization_id, 'user.manage'::text) AND (NOT is_system)));


--
-- Name: teams user managers delete teams; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers delete teams" ON public.teams FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: role_permissions user managers grant permissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers grant permissions" ON public.role_permissions FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.roles r
  WHERE ((r.id = role_permissions.role_id) AND (NOT r.is_system) AND public.has_permission(auth.uid(), r.organization_id, 'user.manage'::text)))));


--
-- Name: org_members user managers remove members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers remove members" ON public.org_members FOR DELETE TO authenticated USING ((public.has_permission(auth.uid(), organization_id, 'user.manage'::text) AND (user_id <> auth.uid())));


--
-- Name: team_members user managers remove team members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers remove team members" ON public.team_members FOR DELETE TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.teams t
  WHERE ((t.id = team_members.team_id) AND public.has_permission(auth.uid(), t.organization_id, 'user.manage'::text)))));


--
-- Name: role_permissions user managers revoke permissions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers revoke permissions" ON public.role_permissions FOR DELETE TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.roles r
  WHERE ((r.id = role_permissions.role_id) AND (NOT r.is_system) AND public.has_permission(auth.uid(), r.organization_id, 'user.manage'::text)))));


--
-- Name: org_members user managers update members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers update members" ON public.org_members FOR UPDATE TO authenticated USING ((public.has_permission(auth.uid(), organization_id, 'user.manage'::text) AND (user_id <> auth.uid()))) WITH CHECK ((public.has_permission(auth.uid(), organization_id, 'user.manage'::text) AND (user_id <> auth.uid())));


--
-- Name: roles user managers update roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers update roles" ON public.roles FOR UPDATE TO authenticated USING ((public.has_permission(auth.uid(), organization_id, 'user.manage'::text) AND (NOT is_system))) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: teams user managers update teams; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers update teams" ON public.teams FOR UPDATE TO authenticated USING (public.has_permission(auth.uid(), organization_id, 'user.manage'::text)) WITH CHECK (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: roles user managers write roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers write roles" ON public.roles FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: teams user managers write teams; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "user managers write teams" ON public.teams FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), organization_id, 'user.manage'::text));


--
-- Name: visa_applications visa read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "visa read" ON public.visa_applications FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'visa.view'::text)));


--
-- Name: visa_transactions visa txn read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "visa txn read" ON public.visa_transactions FOR SELECT TO authenticated USING (((organization_id IN ( SELECT public.current_org_ids() AS current_org_ids)) AND public.has_permission(auth.uid(), organization_id, 'visa.view'::text)));


--
-- Name: visa_applications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.visa_applications ENABLE ROW LEVEL SECURITY;

--
-- Name: visa_transactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.visa_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: webhooks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;

--
-- Seed: permission catalog (reference data inserted by the original migrations)
--

INSERT INTO public.permissions VALUES
	('client.view', 'clients', NULL),
	('client.create', 'clients', NULL),
	('client.update', 'clients', NULL),
	('ticket.view', 'tickets', NULL),
	('ticket.create', 'tickets', NULL),
	('ticket.update', 'tickets', NULL),
	('ticket.cancel', 'tickets', NULL),
	('ticket.refund', 'tickets', NULL),
	('visa.view', 'visa', NULL),
	('visa.create', 'visa', NULL),
	('visa.update', 'visa', NULL),
	('package.view', 'packages', NULL),
	('package.create', 'packages', NULL),
	('package.update', 'packages', NULL),
	('invoice.view', 'invoices', NULL),
	('invoice.create', 'invoices', NULL),
	('invoice.update', 'invoices', NULL),
	('invoice.cancel', 'invoices', NULL),
	('payment.view', 'payments', NULL),
	('payment.create', 'payments', NULL),
	('payment.void', 'payments', NULL),
	('supplier.view', 'suppliers', NULL),
	('supplier.manage', 'suppliers', NULL),
	('supplier_payment.create', 'suppliers', NULL),
	('expense.view', 'expenses', NULL),
	('expense.create', 'expenses', NULL),
	('expense.approve', 'expenses', NULL),
	('accounting.view', 'accounting', NULL),
	('accounting.post', 'accounting', NULL),
	('report.view', 'reports', NULL),
	('report.view_profit', 'reports', NULL),
	('document.view', 'documents', NULL),
	('document.upload', 'documents', NULL),
	('document.delete', 'documents', NULL),
	('user.manage', 'settings', NULL),
	('settings.manage', 'settings', NULL),
	('audit.view', 'settings', NULL),
	('visa.cancel', 'visa', 'Cancel a visa application'),
	('visa.refund', 'visa', 'Request or settle a visa refund'),
	('package.cancel', 'packages', 'Cancel a package booking'),
	('package.refund', 'packages', 'Settle a package refund');

--
-- PostgreSQL database dump complete
--



create type public.booking_status as enum ('inquiry','held','confirmed','ticketed','expired','cancelled');
create type public.booking_txn_type as enum ('create','hold','confirm','ticket','expire','cancel');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid references public.branches(id),
  booking_no text not null,
  client_id uuid not null references public.clients(id),
  passenger_id uuid references public.passengers(id),
  airline_id uuid references public.airlines(id),
  pnr text,
  gds text,
  airline_name text,
  cabin_class public.cabin_class not null default 'economy',
  trip_type public.trip_type not null default 'oneway',
  origin text,
  destination text,
  pax integer not null default 1 check (pax > 0),
  booking_date date not null default current_date,
  departure_date date,
  return_date date,
  hold_deadline timestamptz,
  quoted_fare numeric(18,2) not null default 0 check (quoted_fare >= 0),
  estimated_cost numeric(18,2) not null default 0 check (estimated_cost >= 0),
  currency char(3) not null default 'BDT',
  status public.booking_status not null default 'inquiry',
  remarks text,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, booking_no)
);
create index bookings_org_status_idx on public.bookings (organization_id, status);
create index bookings_client_idx on public.bookings (client_id);

create table public.booking_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  booking_id uuid not null references public.bookings(id),
  txn_type public.booking_txn_type not null,
  txn_date date not null default current_date,
  from_status public.booking_status,
  to_status public.booking_status not null,
  notes text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index booking_txn_booking_idx on public.booking_transactions (booking_id, created_at);

grant select, insert, update on public.bookings to authenticated;
grant select on public.booking_transactions to authenticated;
grant all on public.bookings, public.booking_transactions to service_role;

alter table public.bookings enable row level security;
alter table public.booking_transactions enable row level security;

create policy "members read bookings" on public.bookings for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.view'));
create policy "members create bookings" on public.bookings for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.create'));
create policy "members update bookings" on public.bookings for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.update'))
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.update'));

create policy "members read booking history" on public.booking_transactions for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.view'));

create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

alter table public.tickets add column booking_id uuid references public.bookings(id) on delete set null;
create index tickets_booking_idx on public.tickets (booking_id);

create or replace function public.create_booking(
  _org uuid,
  _client_id uuid,
  _passenger_id uuid default null,
  _airline_id uuid default null,
  _pnr text default null,
  _gds text default null,
  _cabin_class public.cabin_class default 'economy',
  _trip_type public.trip_type default 'oneway',
  _origin text default null,
  _destination text default null,
  _pax integer default 1,
  _booking_date date default current_date,
  _departure_date date default null,
  _return_date date default null,
  _hold_deadline timestamptz default null,
  _quoted_fare numeric default 0,
  _estimated_cost numeric default 0,
  _status public.booking_status default 'inquiry',
  _remarks text default null
) returns uuid language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.booking_lifecycle_action(
  _org uuid,
  _booking_id uuid,
  _action public.booking_txn_type,
  _txn_date date default current_date,
  _hold_deadline timestamptz default null,
  _notes text default null
) returns uuid language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.issue_ticket_from_booking(
  _org uuid,
  _booking_id uuid,
  _supplier_base_fare numeric,
  _supplier_tax numeric,
  _supplier_fee numeric,
  _service_charge numeric,
  _discount numeric,
  _direct_expense numeric,
  _selling_price numeric,
  _issue_date date default current_date,
  _remarks text default null
) returns uuid language plpgsql security definer set search_path to 'public' as $$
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

revoke all on function public.create_booking(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamptz, numeric, numeric, public.booking_status, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid, uuid, text, text, public.cabin_class, public.trip_type, text, text, integer, date, date, date, timestamptz, numeric, numeric, public.booking_status, text) to authenticated;
revoke all on function public.booking_lifecycle_action(uuid, uuid, public.booking_txn_type, date, timestamptz, text) from public, anon;
grant execute on function public.booking_lifecycle_action(uuid, uuid, public.booking_txn_type, date, timestamptz, text) to authenticated;
revoke all on function public.issue_ticket_from_booking(uuid, uuid, numeric, numeric, numeric, numeric, numeric, numeric, numeric, date, text) from public, anon;
grant execute on function public.issue_ticket_from_booking(uuid, uuid, numeric, numeric, numeric, numeric, numeric, numeric, numeric, date, text) to authenticated;

create or replace function public.dashboard_kpis(_org uuid, _month date default current_date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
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
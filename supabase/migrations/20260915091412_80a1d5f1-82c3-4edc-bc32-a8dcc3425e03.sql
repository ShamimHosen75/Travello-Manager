create type public.cabin_class as enum ('economy','premium_economy','business','first');
create type public.ticket_txn_type as enum ('issue','reissue','void','cancel','refund_request','refund');

alter table public.tickets
  add column cabin_class public.cabin_class not null default 'economy',
  add column airline_iata text,
  add column gds text,
  add column supplier_base_fare numeric(18,2) not null default 0 check (supplier_base_fare >= 0),
  add column supplier_tax numeric(18,2) not null default 0 check (supplier_tax >= 0),
  add column supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  add column direct_expense numeric(18,2) not null default 0 check (direct_expense >= 0);

update public.tickets set supplier_base_fare = supplier_cost where supplier_cost > 0;

create or replace function public.tickets_derive()
returns trigger
language plpgsql
set search_path to 'public'
as $$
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

create index if not exists tickets_org_pnr_idx on public.tickets (organization_id, pnr);
create index if not exists tickets_org_status_idx on public.tickets (organization_id, status);
create index if not exists tickets_org_departure_idx on public.tickets (organization_id, departure_date);

create table public.ticket_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  ticket_id uuid not null references public.tickets(id) on delete restrict,
  txn_type public.ticket_txn_type not null,
  txn_date date not null default current_date,
  from_status public.ticket_status,
  to_status public.ticket_status not null,
  fare_difference numeric(18,2) not null default 0 check (fare_difference >= 0),
  airline_penalty numeric(18,2) not null default 0 check (airline_penalty >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  agency_service_charge numeric(18,2) not null default 0 check (agency_service_charge >= 0),
  customer_charge numeric(18,2) not null default 0 check (customer_charge >= 0),
  supplier_cost_delta numeric(18,2) not null default 0,
  profit_delta numeric(18,2) not null default 0,
  refundable_amount numeric(18,2) not null default 0 check (refundable_amount >= 0),
  notes text,
  journal_entry_id uuid references public.journal_entries(id),
  created_by uuid,
  created_at timestamptz not null default now()
);

create index ticket_transactions_ticket_idx on public.ticket_transactions (ticket_id, created_at desc);
create index ticket_transactions_org_idx on public.ticket_transactions (organization_id, txn_date desc);

grant select, insert on public.ticket_transactions to authenticated;
grant all on public.ticket_transactions to service_role;

alter table public.ticket_transactions enable row level security;

create policy "ticket txns readable in org"
on public.ticket_transactions for select to authenticated
using (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'ticket.view'));

create policy "ticket txns insertable in org"
on public.ticket_transactions for insert to authenticated
with check (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'ticket.update'));

create or replace function public.create_ticket(
  _org uuid,
  _client_id uuid,
  _passenger_id uuid default null,
  _pnr text default null,
  _airline_name text default null,
  _airline_iata text default null,
  _gds text default null,
  _cabin_class public.cabin_class default 'economy',
  _origin text default null,
  _destination text default null,
  _trip_type public.trip_type default 'oneway',
  _issue_date date default current_date,
  _departure_date date default null,
  _return_date date default null,
  _supplier_base_fare numeric default 0,
  _supplier_tax numeric default 0,
  _supplier_fee numeric default 0,
  _service_charge numeric default 0,
  _discount numeric default 0,
  _direct_expense numeric default 0,
  _selling_price numeric default 0,
  _status public.ticket_status default 'issued',
  _remarks text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_id uuid;
  v_no text;
  v_currency char(3);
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

  select base_currency into v_currency from public.organizations where id = _org;
  v_no := 'TKT-' || lpad(public.next_document_number(_org, 'ticket')::text, 6, '0');

  insert into public.tickets (organization_id, ticket_no, pnr, client_id, passenger_id,
    airline_name, airline_iata, gds, cabin_class, origin, destination, trip_type,
    issue_date, departure_date, return_date,
    supplier_base_fare, supplier_tax, supplier_fee, service_charge, discount,
    direct_expense, selling_price, currency, status, remarks, created_by)
  values (_org, v_no, _pnr, _client_id, _passenger_id,
    _airline_name, upper(nullif(_airline_iata,'')), _gds, coalesce(_cabin_class,'economy'),
    _origin, _destination, coalesce(_trip_type,'oneway'),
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
          jsonb_build_object('ticket_no', v_no, 'client_id', _client_id, 'selling_price', _selling_price));

  return v_id;
end;
$$;

create or replace function public.create_ticket_quick(_org uuid, _client_id uuid, _passenger_id uuid default null, _pnr text default null, _airline_name text default null, _origin text default null, _destination text default null, _trip_type trip_type default 'oneway', _departure_date date default null, _supplier_cost numeric default 0, _service_charge numeric default 0, _discount numeric default 0, _selling_price numeric default 0, _remarks text default null)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

create or replace function public.ticket_lifecycle_action(
  _org uuid,
  _ticket_id uuid,
  _action public.ticket_txn_type,
  _txn_date date default current_date,
  _fare_difference numeric default 0,
  _airline_penalty numeric default 0,
  _supplier_fee numeric default 0,
  _agency_service_charge numeric default 0,
  _customer_charge numeric default 0,
  _refundable_amount numeric default 0,
  _notes text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

revoke all on function public.create_ticket(uuid, uuid, uuid, text, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text) from public, anon;
grant execute on function public.create_ticket(uuid, uuid, uuid, text, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text) to authenticated;

revoke all on function public.ticket_lifecycle_action(uuid, uuid, public.ticket_txn_type, date, numeric, numeric, numeric, numeric, numeric, numeric, text) from public, anon;
grant execute on function public.ticket_lifecycle_action(uuid, uuid, public.ticket_txn_type, date, numeric, numeric, numeric, numeric, numeric, numeric, text) to authenticated;
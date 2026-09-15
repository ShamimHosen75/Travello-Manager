create table public.airlines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  iata_code text,
  icao_code text,
  country text,
  default_supplier_id uuid references public.suppliers(id) on delete set null,
  notes text,
  is_active boolean not null default true,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create unique index airlines_org_iata_key on public.airlines (organization_id, upper(iata_code)) where iata_code is not null;
create unique index airlines_org_name_key on public.airlines (organization_id, lower(name));
create index airlines_org_active_idx on public.airlines (organization_id, is_active);

grant select, insert, update on public.airlines to authenticated;
grant all on public.airlines to service_role;
alter table public.airlines enable row level security;

create policy "airlines viewable in org"
on public.airlines for select to authenticated
using (organization_id in (select public.current_org_ids())
   and public.has_permission(auth.uid(), organization_id, 'supplier.view'));

create policy "airlines insertable in org"
on public.airlines for insert to authenticated
with check (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));

create policy "airlines updatable in org"
on public.airlines for update to authenticated
using (organization_id in (select public.current_org_ids())
   and public.has_permission(auth.uid(), organization_id, 'supplier.manage'))
with check (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));

create trigger airlines_touch before update on public.airlines
for each row execute function public.touch_updated_at();

create table public.airline_fares (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  airline_id uuid not null references public.airlines(id) on delete cascade,
  origin text not null,
  destination text not null,
  cabin_class public.cabin_class not null default 'economy',
  trip_type public.trip_type not null default 'oneway',
  supplier_base_fare numeric(18,2) not null default 0 check (supplier_base_fare >= 0),
  supplier_tax numeric(18,2) not null default 0 check (supplier_tax >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  selling_price numeric(18,2) not null default 0 check (selling_price >= 0),
  currency char(3) not null default 'BDT',
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create unique index airline_fares_key on public.airline_fares
  (organization_id, airline_id, upper(origin), upper(destination), cabin_class, trip_type);
create index airline_fares_org_airline_idx on public.airline_fares (organization_id, airline_id);

grant select, insert, update on public.airline_fares to authenticated;
grant all on public.airline_fares to service_role;
alter table public.airline_fares enable row level security;

create policy "airline fares viewable in org"
on public.airline_fares for select to authenticated
using (organization_id in (select public.current_org_ids())
   and public.has_permission(auth.uid(), organization_id, 'supplier.view'));

create policy "airline fares insertable in org"
on public.airline_fares for insert to authenticated
with check (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));

create policy "airline fares updatable in org"
on public.airline_fares for update to authenticated
using (organization_id in (select public.current_org_ids())
   and public.has_permission(auth.uid(), organization_id, 'supplier.manage'))
with check (organization_id in (select public.current_org_ids())
       and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));

create trigger airline_fares_touch before update on public.airline_fares
for each row execute function public.touch_updated_at();

create or replace function public.airline_fare_org_guard()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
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

create trigger airline_fares_org_check before insert or update on public.airline_fares
for each row execute function public.airline_fare_org_guard();

alter table public.tickets
  add column airline_id uuid references public.airlines(id) on delete restrict;

create index tickets_org_airline_idx on public.tickets (organization_id, airline_id);

create or replace function public.create_airline(
  _org uuid,
  _name text,
  _iata_code text default null,
  _icao_code text default null,
  _country text default null,
  _default_supplier_id uuid default null,
  _notes text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

create or replace function public.upsert_airline_fare(
  _org uuid,
  _airline_id uuid,
  _origin text,
  _destination text,
  _cabin_class public.cabin_class default 'economy',
  _trip_type public.trip_type default 'oneway',
  _supplier_base_fare numeric default 0,
  _supplier_tax numeric default 0,
  _supplier_fee numeric default 0,
  _selling_price numeric default 0
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

drop function if exists public.create_ticket(uuid, uuid, uuid, text, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text);

create or replace function public.create_ticket(
  _org uuid,
  _client_id uuid,
  _passenger_id uuid default null,
  _pnr text default null,
  _airline_id uuid default null,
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

revoke all on function public.airline_fare_org_guard() from anon, public, authenticated;
revoke all on function public.create_airline(uuid, text, text, text, text, uuid, text) from anon, public;
revoke all on function public.upsert_airline_fare(uuid, uuid, text, text, public.cabin_class, public.trip_type, numeric, numeric, numeric, numeric) from anon, public;
grant execute on function public.create_airline(uuid, text, text, text, text, uuid, text) to authenticated;
grant execute on function public.upsert_airline_fare(uuid, uuid, text, text, public.cabin_class, public.trip_type, numeric, numeric, numeric, numeric) to authenticated;
grant execute on function public.create_ticket(uuid, uuid, uuid, text, uuid, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text) to authenticated;
revoke all on function public.create_ticket(uuid, uuid, uuid, text, uuid, text, text, text, public.cabin_class, text, text, public.trip_type, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.ticket_status, text) from anon, public;
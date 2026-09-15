
create type public.client_type as enum ('individual','corporate','agent','sub_agent');
create type public.party_status as enum ('active','inactive','blocked');
create type public.trip_type as enum ('oneway','round','multicity');
create type public.ticket_status as enum ('booked','issued','reissued','void','cancelled','refund_requested','refunded');

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  client_code text not null,
  type public.client_type not null default 'individual',
  name text not null,
  company text,
  phone text,
  phone_alt text,
  email text,
  address text,
  country text,
  nid text,
  passport_no text,
  opening_balance numeric(18,2) not null default 0 check (opening_balance >= 0),
  credit_limit numeric(18,2) not null default 0 check (credit_limit >= 0),
  notes text,
  status public.party_status not null default 'active',
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, client_code)
);
create index on public.clients (organization_id, name);
create index on public.clients (organization_id, status);

create table public.passengers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  title text,
  full_name text not null,
  dob date,
  gender text,
  nationality text,
  passport_no text,
  passport_issue date,
  passport_expiry date,
  notes text,
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index on public.passengers (organization_id, client_id);
create index on public.passengers (organization_id, passport_expiry);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  ticket_no text not null,
  pnr text,
  client_id uuid not null references public.clients(id) on delete restrict,
  passenger_id uuid references public.passengers(id) on delete set null,
  airline_name text,
  origin text,
  destination text,
  trip_type public.trip_type not null default 'oneway',
  issue_date date not null default current_date,
  departure_date date,
  return_date date,
  base_fare numeric(18,2) not null default 0 check (base_fare >= 0),
  tax numeric(18,2) not null default 0 check (tax >= 0),
  supplier_cost numeric(18,2) not null default 0 check (supplier_cost >= 0),
  service_charge numeric(18,2) not null default 0 check (service_charge >= 0),
  discount numeric(18,2) not null default 0 check (discount >= 0),
  selling_price numeric(18,2) not null default 0 check (selling_price >= 0),
  profit numeric(18,2) not null default 0,
  currency char(3) not null default 'BDT',
  status public.ticket_status not null default 'issued',
  remarks text,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, ticket_no)
);
create index on public.tickets (organization_id, issue_date desc);
create index on public.tickets (organization_id, client_id);

-- ===== derived values / integrity =====
create or replace function public.tickets_derive()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.profit := coalesce(new.selling_price,0) - coalesce(new.supplier_cost,0) - coalesce(new.discount,0);
  new.updated_at := now();
  return new;
end;
$$;
create trigger tickets_derive_biu before insert or update on public.tickets
for each row execute function public.tickets_derive();

create or replace function public.passenger_client_same_org()
returns trigger
language plpgsql
set search_path = public
as $$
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
create trigger passengers_org_check before insert or update on public.passengers
for each row execute function public.passenger_client_same_org();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end; $$;
create trigger clients_touch before update on public.clients
for each row execute function public.touch_updated_at();

-- ===== helpers =====
create or replace function public.create_client(
  _org uuid,
  _name text,
  _type public.client_type default 'individual',
  _phone text default null,
  _email text default null,
  _company text default null,
  _address text default null,
  _country text default null,
  _opening_balance numeric default 0,
  _credit_limit numeric default 0,
  _notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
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

create or replace function public.create_ticket_quick(
  _org uuid,
  _client_id uuid,
  _passenger_id uuid default null,
  _pnr text default null,
  _airline_name text default null,
  _origin text default null,
  _destination text default null,
  _trip_type public.trip_type default 'oneway',
  _departure_date date default null,
  _supplier_cost numeric default 0,
  _service_charge numeric default 0,
  _discount numeric default 0,
  _selling_price numeric default 0,
  _remarks text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_no text;
  v_currency char(3);
begin
  if not public.has_permission(auth.uid(), _org, 'ticket.create') then
    raise exception 'permission denied: ticket.create';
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

  insert into public.tickets (organization_id, ticket_no, pnr, client_id, passenger_id, airline_name,
    origin, destination, trip_type, departure_date, supplier_cost, service_charge, discount,
    selling_price, currency, remarks, created_by, status)
  values (_org, v_no, _pnr, _client_id, _passenger_id, _airline_name, _origin, _destination,
    coalesce(_trip_type,'oneway'), _departure_date, coalesce(_supplier_cost,0),
    coalesce(_service_charge,0), coalesce(_discount,0), coalesce(_selling_price,0),
    coalesce(v_currency,'BDT'), _remarks, auth.uid(), 'issued')
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'ticket.create', 'tickets', v_id,
          jsonb_build_object('ticket_no', v_no, 'client_id', _client_id, 'selling_price', _selling_price));

  return v_id;
end;
$$;

-- ===== grants =====
grant select, insert, update on public.clients to authenticated;
grant select, insert, update on public.passengers to authenticated;
grant select, insert, update on public.tickets to authenticated;
grant all on public.clients, public.passengers, public.tickets to service_role;

revoke all on function public.create_client(uuid, text, public.client_type, text, text, text, text, text, numeric, numeric, text) from anon, public;
grant execute on function public.create_client(uuid, text, public.client_type, text, text, text, text, text, numeric, numeric, text) to authenticated;
revoke all on function public.create_ticket_quick(uuid, uuid, uuid, text, text, text, text, public.trip_type, date, numeric, numeric, numeric, numeric, text) from anon, public;
grant execute on function public.create_ticket_quick(uuid, uuid, uuid, text, text, text, text, public.trip_type, date, numeric, numeric, numeric, numeric, text) to authenticated;

-- ===== RLS =====
alter table public.clients enable row level security;
alter table public.passengers enable row level security;
alter table public.tickets enable row level security;

create policy "members read clients" on public.clients for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.view'));
create policy "members create clients" on public.clients for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.create'));
create policy "members update clients" on public.clients for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'))
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'));

create policy "members read passengers" on public.passengers for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.view'));
create policy "members create passengers" on public.passengers for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.create'));
create policy "members update passengers" on public.passengers for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'))
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'));

create policy "members read tickets" on public.tickets for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.view'));
create policy "members create tickets" on public.tickets for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.create'));
create policy "members update tickets" on public.tickets for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.update'))
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'ticket.update'));

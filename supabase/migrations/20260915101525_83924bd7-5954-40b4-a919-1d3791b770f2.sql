create type public.package_status as enum ('draft','confirmed','in_progress','completed','cancelled','refunded');
create type public.package_txn_type as enum ('create','confirm','start','complete','cancel','refund');

insert into public.permissions (code, category, description) values
  ('package.cancel','packages','Cancel a package booking'),
  ('package.refund','packages','Settle a package refund')
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select rl.id, p.code from public.roles rl
cross join (values ('package.cancel'),('package.refund')) as p(code)
where rl.slug in ('owner','admin','manager','accountant')
on conflict do nothing;

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  booking_no text not null,
  client_id uuid not null references public.clients(id) on delete restrict,
  passenger_id uuid references public.passengers(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete restrict,
  supplier_bill_id uuid references public.supplier_bills(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete set null,
  title text not null,
  destination text,
  package_type text,
  pax int not null default 1 check (pax > 0),
  start_date date,
  end_date date,
  booking_date date not null default current_date,
  hotel_cost numeric(18,2) not null default 0 check (hotel_cost >= 0),
  transport_cost numeric(18,2) not null default 0 check (transport_cost >= 0),
  other_cost numeric(18,2) not null default 0 check (other_cost >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  supplier_cost numeric(18,2) not null default 0 check (supplier_cost >= 0),
  service_charge numeric(18,2) not null default 0 check (service_charge >= 0),
  discount numeric(18,2) not null default 0 check (discount >= 0),
  direct_expense numeric(18,2) not null default 0 check (direct_expense >= 0),
  selling_price numeric(18,2) not null default 0 check (selling_price >= 0),
  profit numeric(18,2) not null default 0,
  currency char(3) not null default 'BDT',
  status public.package_status not null default 'draft',
  remarks text,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create unique index packages_org_no_idx on public.packages (organization_id, booking_no);
create index packages_org_status_idx on public.packages (organization_id, status);
create index packages_org_client_idx on public.packages (organization_id, client_id);
create index packages_org_supplier_idx on public.packages (organization_id, supplier_id);
create index packages_org_start_idx on public.packages (organization_id, start_date);
create index packages_org_invoice_idx on public.packages (organization_id, invoice_id);

create table public.package_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  package_id uuid not null references public.packages(id) on delete restrict,
  txn_type public.package_txn_type not null,
  txn_date date not null default current_date,
  from_status public.package_status,
  to_status public.package_status not null,
  penalty numeric(18,2) not null default 0 check (penalty >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  agency_service_charge numeric(18,2) not null default 0 check (agency_service_charge >= 0),
  customer_charge numeric(18,2) not null default 0 check (customer_charge >= 0),
  refundable_amount numeric(18,2) not null default 0 check (refundable_amount >= 0),
  supplier_cost_delta numeric(18,2) not null default 0,
  profit_delta numeric(18,2) not null default 0,
  notes text,
  journal_entry_id uuid references public.journal_entries(id) on delete set null,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index package_txn_pkg_idx on public.package_transactions (package_id, created_at);

create or replace function public.packages_derive()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  new.supplier_cost := coalesce(new.hotel_cost,0) + coalesce(new.transport_cost,0)
                     + coalesce(new.other_cost,0) + coalesce(new.supplier_fee,0);
  new.profit := coalesce(new.selling_price,0) - new.supplier_cost
              - coalesce(new.discount,0) - coalesce(new.direct_expense,0);
  new.destination := upper(nullif(trim(coalesce(new.destination,'')), ''));
  return new;
end;
$$;
create trigger packages_derive_biu before insert or update on public.packages
  for each row execute function public.packages_derive();
create trigger packages_touch before update on public.packages
  for each row execute function public.touch_updated_at();

grant select, insert, update on public.packages to authenticated;
grant all on public.packages to service_role;
grant select, insert on public.package_transactions to authenticated;
grant all on public.package_transactions to service_role;

alter table public.packages enable row level security;
alter table public.package_transactions enable row level security;

create policy "packages readable by members with package.view" on public.packages
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'package.view'));
create policy "package history readable by members with package.view" on public.package_transactions
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'package.view'));

create or replace function public.create_package(
  _org uuid, _client_id uuid, _title text,
  _passenger_id uuid default null, _supplier_id uuid default null,
  _destination text default null, _package_type text default null, _pax int default 1,
  _start_date date default null, _end_date date default null, _booking_date date default current_date,
  _hotel_cost numeric default 0, _transport_cost numeric default 0, _other_cost numeric default 0,
  _supplier_fee numeric default 0, _service_charge numeric default 0, _discount numeric default 0,
  _direct_expense numeric default 0, _selling_price numeric default 0,
  _status public.package_status default 'draft', _remarks text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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
  values (_org, v_id, case when _status = 'confirmed' then 'confirm' else 'create' end,
    coalesce(_booking_date, current_date), null, _status, _remarks, auth.uid());

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'package.create', 'packages', v_id,
          jsonb_build_object('booking_no', v_no, 'selling_price', coalesce(_selling_price,0)));
  return v_id;
end;
$$;

create or replace function public.package_lifecycle_action(
  _org uuid, _package_id uuid, _action public.package_txn_type,
  _txn_date date default current_date, _penalty numeric default 0,
  _supplier_fee numeric default 0, _agency_service_charge numeric default 0,
  _customer_charge numeric default 0, _refundable_amount numeric default 0,
  _notes text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.create_supplier_bill_from_packages(
  _org uuid, _supplier_id uuid, _package_ids uuid[],
  _bill_date date default current_date, _due_date date default null, _reference text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

-- invoicing now also covers package bookings
drop function if exists public.create_invoice_from_sales(uuid, uuid, uuid[], uuid[], date, date, text);
create or replace function public.create_invoice_from_sales(
  _org uuid, _client_id uuid,
  _ticket_ids uuid[] default '{}', _visa_ids uuid[] default '{}', _package_ids uuid[] default '{}',
  _invoice_date date default current_date, _due_date date default null, _reference text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

revoke all on function public.create_package(uuid, uuid, text, uuid, uuid, text, text, int, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.package_status, text) from anon, public;
revoke all on function public.package_lifecycle_action(uuid, uuid, public.package_txn_type, date, numeric, numeric, numeric, numeric, numeric, text) from anon, public;
revoke all on function public.create_supplier_bill_from_packages(uuid, uuid, uuid[], date, date, text) from anon, public;
revoke all on function public.create_invoice_from_sales(uuid, uuid, uuid[], uuid[], uuid[], date, date, text) from anon, public;
grant execute on function public.create_package(uuid, uuid, text, uuid, uuid, text, text, int, date, date, date, numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric, public.package_status, text) to authenticated;
grant execute on function public.package_lifecycle_action(uuid, uuid, public.package_txn_type, date, numeric, numeric, numeric, numeric, numeric, text) to authenticated;
grant execute on function public.create_supplier_bill_from_packages(uuid, uuid, uuid[], date, date, text) to authenticated;
grant execute on function public.create_invoice_from_sales(uuid, uuid, uuid[], uuid[], uuid[], date, date, text) to authenticated;

-- ============ enums ============
create type public.visa_status as enum
  ('draft','submitted','in_process','approved','rejected','delivered','cancelled','refunded');

create type public.visa_txn_type as enum
  ('create','submit','process','approve','reject','deliver','cancel','refund');

-- ============ permissions ============
insert into public.permissions (code, category, description) values
  ('visa.cancel','visa','Cancel a visa application'),
  ('visa.refund','visa','Request or settle a visa refund')
on conflict (code) do nothing;

-- backfill on existing orgs
insert into public.role_permissions (role_id, permission_code)
select rl.id, c.code
from public.roles rl
cross join (values ('visa.cancel'),('visa.refund')) as c(code)
where rl.slug in ('owner','admin','manager','accountant','visa')
on conflict do nothing;

-- ============ visa_applications ============
create table public.visa_applications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  application_no text not null,
  client_id uuid not null references public.clients(id) on delete restrict,
  passenger_id uuid references public.passengers(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  supplier_bill_id uuid references public.supplier_bills(id) on delete set null,
  country text not null,
  visa_type text,
  entry_type text,
  embassy text,
  supplier_ref text,
  applied_date date not null default current_date,
  submitted_date date,
  expected_date date,
  decision_date date,
  visa_number text,
  visa_issue_date date,
  visa_expiry_date date,
  embassy_fee numeric(18,2) not null default 0 check (embassy_fee >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  supplier_cost numeric(18,2) not null default 0 check (supplier_cost >= 0),
  service_charge numeric(18,2) not null default 0 check (service_charge >= 0),
  discount numeric(18,2) not null default 0 check (discount >= 0),
  direct_expense numeric(18,2) not null default 0 check (direct_expense >= 0),
  selling_price numeric(18,2) not null default 0 check (selling_price >= 0),
  profit numeric(18,2) not null default 0,
  currency char(3) not null default 'BDT',
  status public.visa_status not null default 'draft',
  remarks text,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create unique index visa_applications_org_no_idx on public.visa_applications (organization_id, application_no);
create index visa_applications_org_status_idx on public.visa_applications (organization_id, status);
create index visa_applications_org_client_idx on public.visa_applications (organization_id, client_id);
create index visa_applications_org_supplier_idx on public.visa_applications (organization_id, supplier_id);
create index visa_applications_org_applied_idx on public.visa_applications (organization_id, applied_date);
create index visa_applications_expiry_idx on public.visa_applications (organization_id, visa_expiry_date);

grant select, insert, update on public.visa_applications to authenticated;
grant all on public.visa_applications to service_role;
alter table public.visa_applications enable row level security;

create policy "visa read" on public.visa_applications for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'visa.view'));
create policy "visa create" on public.visa_applications for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'visa.create'));
create policy "visa update" on public.visa_applications for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'visa.update'))
  with check (organization_id in (select public.current_org_ids()));

-- ============ visa_transactions ============
create table public.visa_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  application_id uuid not null references public.visa_applications(id) on delete restrict,
  txn_type public.visa_txn_type not null,
  txn_date date not null default current_date,
  from_status public.visa_status,
  to_status public.visa_status not null,
  penalty numeric(18,2) not null default 0 check (penalty >= 0),
  supplier_fee numeric(18,2) not null default 0 check (supplier_fee >= 0),
  agency_service_charge numeric(18,2) not null default 0 check (agency_service_charge >= 0),
  customer_charge numeric(18,2) not null default 0 check (customer_charge >= 0),
  refundable_amount numeric(18,2) not null default 0 check (refundable_amount >= 0),
  supplier_cost_delta numeric(18,2) not null default 0,
  profit_delta numeric(18,2) not null default 0,
  notes text,
  journal_entry_id uuid references public.journal_entries(id),
  created_by uuid,
  created_at timestamptz not null default now()
);

create index visa_transactions_app_idx on public.visa_transactions (application_id, created_at);

grant select, insert on public.visa_transactions to authenticated;
grant all on public.visa_transactions to service_role;
alter table public.visa_transactions enable row level security;

create policy "visa txn read" on public.visa_transactions for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'visa.view'));
create policy "visa txn create" on public.visa_transactions for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'visa.update'));

-- ============ derive trigger ============
create or replace function public.visa_derive()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  new.supplier_cost := coalesce(new.embassy_fee,0) + coalesce(new.supplier_fee,0);
  new.profit := coalesce(new.selling_price,0) - new.supplier_cost
                - coalesce(new.discount,0) - coalesce(new.direct_expense,0);
  new.country := upper(btrim(new.country));
  new.updated_at := now();
  return new;
end;
$$;

create trigger visa_derive_biu before insert or update on public.visa_applications
for each row execute function public.visa_derive();

-- ============ create_visa_application ============
create or replace function public.create_visa_application(
  _org uuid,
  _client_id uuid,
  _country text,
  _passenger_id uuid default null,
  _supplier_id uuid default null,
  _visa_type text default null,
  _entry_type text default null,
  _embassy text default null,
  _supplier_ref text default null,
  _applied_date date default current_date,
  _expected_date date default null,
  _embassy_fee numeric default 0,
  _supplier_fee numeric default 0,
  _service_charge numeric default 0,
  _discount numeric default 0,
  _direct_expense numeric default 0,
  _selling_price numeric default 0,
  _status public.visa_status default 'draft',
  _remarks text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

revoke all on function public.create_visa_application(uuid,uuid,text,uuid,uuid,text,text,text,text,date,date,numeric,numeric,numeric,numeric,numeric,numeric,public.visa_status,text) from public, anon;
grant execute on function public.create_visa_application(uuid,uuid,text,uuid,uuid,text,text,text,text,date,date,numeric,numeric,numeric,numeric,numeric,numeric,public.visa_status,text) to authenticated;

-- ============ visa_lifecycle_action ============
create or replace function public.visa_lifecycle_action(
  _org uuid,
  _application_id uuid,
  _action public.visa_txn_type,
  _txn_date date default current_date,
  _penalty numeric default 0,
  _supplier_fee numeric default 0,
  _agency_service_charge numeric default 0,
  _customer_charge numeric default 0,
  _refundable_amount numeric default 0,
  _visa_number text default null,
  _visa_issue_date date default null,
  _visa_expiry_date date default null,
  _notes text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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

revoke all on function public.visa_lifecycle_action(uuid,uuid,public.visa_txn_type,date,numeric,numeric,numeric,numeric,numeric,text,date,date,text) from public, anon;
grant execute on function public.visa_lifecycle_action(uuid,uuid,public.visa_txn_type,date,numeric,numeric,numeric,numeric,numeric,text,date,date,text) to authenticated;

-- ============ dashboard KPIs ============
create or replace function public.dashboard_kpis(_org uuid, _month date default current_date)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_start date := date_trunc('month', coalesce(_month, current_date))::date;
  v_end date := (date_trunc('month', coalesce(_month, current_date)) + interval '1 month')::date;
  v_prev_start date := (date_trunc('month', coalesce(_month, current_date)) - interval '1 month')::date;
  v_profit boolean;
  r jsonb := '{}'::jsonb;
  v_t_sales numeric(18,2); v_t_profit numeric(18,2);
  v_p_sales numeric(18,2); v_p_profit numeric(18,2);
  v_v_sales numeric(18,2); v_v_profit numeric(18,2);
  v_pv_sales numeric(18,2); v_pv_profit numeric(18,2);
  v_payable numeric(18,2); v_cash numeric(18,2); v_receivable numeric(18,2);
  v_pipeline int; v_expiring int; v_upcoming int;
begin
  if not public.has_permission(auth.uid(), _org, 'report.view') then
    raise exception 'permission denied: report.view';
  end if;
  v_profit := public.has_permission(auth.uid(), _org, 'report.view_profit');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_t_sales, v_t_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_start and issue_date < v_end and status not in ('void','cancelled');
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_p_sales, v_p_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_prev_start and issue_date < v_start and status not in ('void','cancelled');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_v_sales, v_v_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_start and applied_date < v_end and status <> 'cancelled';
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_pv_sales, v_pv_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_prev_start and applied_date < v_start and status <> 'cancelled';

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

  select count(*) into v_pipeline from public.visa_applications
   where organization_id = _org and status in ('draft','submitted','in_process');

  select count(*) into v_expiring from public.passengers
   where organization_id = _org and is_active
     and passport_expiry is not null
     and passport_expiry between current_date and (current_date + interval '180 days')::date;

  select count(*) into v_upcoming from public.tickets
   where organization_id = _org and status in ('booked','issued','reissued')
     and departure_date is not null
     and departure_date between current_date and (current_date + interval '14 days')::date;

  r := jsonb_build_object(
    'month_start', v_start,
    'sales', v_t_sales + v_v_sales,
    'sales_prev', v_p_sales + v_pv_sales,
    'ticket_sales', v_t_sales,
    'visa_sales', v_v_sales,
    'supplier_payable', v_payable,
    'client_receivable', v_receivable,
    'cash_and_bank', v_cash,
    'visa_pipeline', v_pipeline,
    'passports_expiring', v_expiring,
    'upcoming_travel', v_upcoming,
    'show_profit', v_profit
  );
  if v_profit then
    r := r || jsonb_build_object('profit', v_t_profit + v_v_profit,
                                 'profit_prev', v_p_profit + v_pv_profit);
  end if;
  return r;
end;
$$;

revoke all on function public.dashboard_kpis(uuid, date) from public, anon;
grant execute on function public.dashboard_kpis(uuid, date) to authenticated;

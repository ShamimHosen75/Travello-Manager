
-- ============ ENUMS ============
create type public.org_status as enum ('active','suspended','trial');
create type public.account_type as enum ('asset','liability','equity','revenue','cost_of_sales','expense');
create type public.journal_status as enum ('draft','posted','reversed');
create type public.financial_account_kind as enum ('cash','bank','mobile');

-- ============ CORE TENANCY ============
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  logo_path text,
  phone text,
  email text,
  website text,
  address text,
  country text default 'Bangladesh',
  base_currency char(3) not null default 'BDT',
  timezone text not null default 'Asia/Dhaka',
  invoice_prefix text not null default 'INV',
  fy_start_month int not null default 7 check (fy_start_month between 1 and 12),
  tax_settings jsonb not null default '{}'::jsonb,
  status public.org_status not null default 'trial',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text,
  phone text,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, code)
);

create table public.profiles (
  id uuid primary key,
  full_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.permissions (
  code text primary key,
  category text not null,
  description text
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  unique (organization_id, slug)
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  primary key (role_id, permission_code)
);

create table public.org_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  role_id uuid not null references public.roles(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, user_id)
);
create index on public.org_members (user_id) where is_active;

-- ============ ACCOUNTING CORE ============
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null,
  name text not null,
  type public.account_type not null,
  parent_id uuid references public.accounts(id) on delete set null,
  is_system boolean not null default false,
  currency char(3),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  kind public.financial_account_kind not null,
  account_id uuid not null references public.accounts(id) on delete restrict,
  bank_name text,
  account_no text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  entry_no text not null,
  entry_date date not null default current_date,
  memo text,
  source_type text,
  source_id uuid,
  status public.journal_status not null default 'posted',
  reversed_by_entry_id uuid references public.journal_entries(id) on delete set null,
  posted_at timestamptz,
  posted_by uuid,
  created_at timestamptz not null default now(),
  unique (organization_id, entry_no)
);
create index on public.journal_entries (organization_id, entry_date, status);

create table public.journal_entry_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entry_id uuid not null references public.journal_entries(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  debit numeric(18,2) not null default 0 check (debit >= 0),
  credit numeric(18,2) not null default 0 check (credit >= 0),
  party_type text,
  party_id uuid,
  memo text,
  created_at timestamptz not null default now(),
  check ((debit = 0) <> (credit = 0))
);
create index on public.journal_entry_lines (account_id, entry_id);
create index on public.journal_entry_lines (party_type, party_id);

create table public.document_sequences (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  doc_type text not null,
  period text not null default '',
  next_value bigint not null default 1,
  primary key (organization_id, doc_type, period)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid,
  action text not null,
  entity_type text,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  ip text,
  created_at timestamptz not null default now()
);
create index on public.audit_logs (organization_id, created_at desc);

-- ============ HELPERS ============
create or replace function public.current_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.org_members
  where user_id = auth.uid() and is_active
$$;

create or replace function public.has_permission(_user_id uuid, _org uuid, _code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.org_members m
    join public.role_permissions rp on rp.role_id = m.role_id
    where m.user_id = _user_id
      and m.organization_id = _org
      and m.is_active
      and rp.permission_code = _code
  )
$$;

create or replace function public.next_document_number(_org uuid, _doc_type text, _period text default '')
returns bigint
language plpgsql
security definer
set search_path = public
as $$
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

create or replace function public.post_journal(
  _org uuid, _entry_date date, _source_type text, _source_id uuid,
  _memo text, _lines jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entry uuid;
  v_no text;
  v_debit numeric(18,2) := 0;
  v_credit numeric(18,2) := 0;
  v_count int := 0;
  l jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;

  for l in select * from jsonb_array_elements(_lines) loop
    v_debit := v_debit + coalesce((l->>'debit')::numeric, 0);
    v_credit := v_credit + coalesce((l->>'credit')::numeric, 0);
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
  select _org, v_entry, (l->>'account_id')::uuid,
         coalesce((l->>'debit')::numeric, 0), coalesce((l->>'credit')::numeric, 0),
         l->>'party_type', nullif(l->>'party_id','')::uuid, l->>'memo'
  from jsonb_array_elements(_lines) l;

  return v_entry;
end;
$$;

create or replace view public.v_trial_balance as
select
  l.organization_id,
  a.id as account_id,
  a.code,
  a.name,
  a.type,
  sum(l.debit) as total_debit,
  sum(l.credit) as total_credit,
  sum(l.debit) - sum(l.credit) as balance
from public.journal_entry_lines l
join public.accounts a on a.id = l.account_id
join public.journal_entries e on e.id = l.entry_id
where e.status = 'posted'
group by l.organization_id, a.id, a.code, a.name, a.type;

-- ============ SEED PERMISSIONS ============
insert into public.permissions (code, category) values
 ('client.view','clients'),('client.create','clients'),('client.update','clients'),
 ('ticket.view','tickets'),('ticket.create','tickets'),('ticket.update','tickets'),('ticket.cancel','tickets'),('ticket.refund','tickets'),
 ('visa.view','visa'),('visa.create','visa'),('visa.update','visa'),
 ('package.view','packages'),('package.create','packages'),('package.update','packages'),
 ('invoice.view','invoices'),('invoice.create','invoices'),('invoice.update','invoices'),('invoice.cancel','invoices'),
 ('payment.view','payments'),('payment.create','payments'),('payment.void','payments'),
 ('supplier.view','suppliers'),('supplier.manage','suppliers'),('supplier_payment.create','suppliers'),
 ('expense.view','expenses'),('expense.create','expenses'),('expense.approve','expenses'),
 ('accounting.view','accounting'),('accounting.post','accounting'),
 ('report.view','reports'),('report.view_profit','reports'),
 ('document.view','documents'),('document.upload','documents'),('document.delete','documents'),
 ('user.manage','settings'),('settings.manage','settings'),('audit.view','settings');

-- ============ ORG BOOTSTRAP ============
create or replace function public.seed_org_defaults(_org uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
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

create or replace function public.create_organization(
  _name text,
  _full_name text default null,
  _base_currency char(3) default 'BDT',
  _country text default 'Bangladesh'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_owner uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  insert into public.profiles (id, full_name, email)
  values (v_uid, _full_name, (select email from auth.users where id = v_uid))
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

-- ============ GRANTS ============
grant select, insert, update on public.organizations to authenticated;
grant select, insert, update on public.branches to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.permissions to authenticated;
grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, delete on public.role_permissions to authenticated;
grant select, insert, update, delete on public.org_members to authenticated;
grant select, insert, update on public.accounts to authenticated;
grant select, insert, update on public.financial_accounts to authenticated;
grant select on public.journal_entries to authenticated;
grant select on public.journal_entry_lines to authenticated;
grant select on public.document_sequences to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant select on public.v_trial_balance to authenticated;
grant all on public.organizations, public.branches, public.profiles, public.permissions,
  public.roles, public.role_permissions, public.org_members, public.accounts,
  public.financial_accounts, public.journal_entries, public.journal_entry_lines,
  public.document_sequences, public.audit_logs to service_role;

-- ============ RLS ============
alter table public.organizations enable row level security;
alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.org_members enable row level security;
alter table public.accounts enable row level security;
alter table public.financial_accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_entry_lines enable row level security;
alter table public.document_sequences enable row level security;
alter table public.audit_logs enable row level security;

create policy "members read own orgs" on public.organizations for select to authenticated
  using (id in (select public.current_org_ids()));
create policy "settings managers update org" on public.organizations for update to authenticated
  using (public.has_permission(auth.uid(), id, 'settings.manage'))
  with check (public.has_permission(auth.uid(), id, 'settings.manage'));

create policy "members read branches" on public.branches for select to authenticated
  using (organization_id in (select public.current_org_ids()));
create policy "managers write branches" on public.branches for insert to authenticated
  with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "managers update branches" on public.branches for update to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'settings.manage'))
  with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "read permissions" on public.permissions for select to authenticated using (true);

create policy "members read roles" on public.roles for select to authenticated
  using (organization_id in (select public.current_org_ids()));
create policy "user managers write roles" on public.roles for insert to authenticated
  with check (public.has_permission(auth.uid(), organization_id, 'user.manage'));
create policy "user managers update roles" on public.roles for update to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'user.manage') and not is_system)
  with check (public.has_permission(auth.uid(), organization_id, 'user.manage'));
create policy "user managers delete roles" on public.roles for delete to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'user.manage') and not is_system);

create policy "members read role permissions" on public.role_permissions for select to authenticated
  using (exists (select 1 from public.roles r where r.id = role_id and r.organization_id in (select public.current_org_ids())));
create policy "user managers grant permissions" on public.role_permissions for insert to authenticated
  with check (exists (select 1 from public.roles r where r.id = role_id and not r.is_system
    and public.has_permission(auth.uid(), r.organization_id, 'user.manage')));
create policy "user managers revoke permissions" on public.role_permissions for delete to authenticated
  using (exists (select 1 from public.roles r where r.id = role_id and not r.is_system
    and public.has_permission(auth.uid(), r.organization_id, 'user.manage')));

create policy "members read members" on public.org_members for select to authenticated
  using (organization_id in (select public.current_org_ids()));
create policy "user managers add members" on public.org_members for insert to authenticated
  with check (public.has_permission(auth.uid(), organization_id, 'user.manage'));
create policy "user managers update members" on public.org_members for update to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'user.manage') and user_id <> auth.uid())
  with check (public.has_permission(auth.uid(), organization_id, 'user.manage') and user_id <> auth.uid());
create policy "user managers remove members" on public.org_members for delete to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'user.manage') and user_id <> auth.uid());

create policy "members read accounts" on public.accounts for select to authenticated
  using (organization_id in (select public.current_org_ids()) and public.has_permission(auth.uid(), organization_id, 'accounting.view'));
create policy "accountants add accounts" on public.accounts for insert to authenticated
  with check (public.has_permission(auth.uid(), organization_id, 'accounting.post'));
create policy "accountants update accounts" on public.accounts for update to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'accounting.post') and not is_system)
  with check (public.has_permission(auth.uid(), organization_id, 'accounting.post'));

create policy "members read financial accounts" on public.financial_accounts for select to authenticated
  using (organization_id in (select public.current_org_ids()) and public.has_permission(auth.uid(), organization_id, 'accounting.view'));
create policy "accountants add financial accounts" on public.financial_accounts for insert to authenticated
  with check (public.has_permission(auth.uid(), organization_id, 'accounting.post'));
create policy "accountants update financial accounts" on public.financial_accounts for update to authenticated
  using (public.has_permission(auth.uid(), organization_id, 'accounting.post'))
  with check (public.has_permission(auth.uid(), organization_id, 'accounting.post'));

create policy "members read journals" on public.journal_entries for select to authenticated
  using (organization_id in (select public.current_org_ids()) and public.has_permission(auth.uid(), organization_id, 'accounting.view'));
create policy "members read journal lines" on public.journal_entry_lines for select to authenticated
  using (organization_id in (select public.current_org_ids()) and public.has_permission(auth.uid(), organization_id, 'accounting.view'));

create policy "members read sequences" on public.document_sequences for select to authenticated
  using (organization_id in (select public.current_org_ids()));

create policy "auditors read logs" on public.audit_logs for select to authenticated
  using (organization_id in (select public.current_org_ids()) and public.has_permission(auth.uid(), organization_id, 'audit.view'));
create policy "members write logs" on public.audit_logs for insert to authenticated
  with check (organization_id in (select public.current_org_ids()));

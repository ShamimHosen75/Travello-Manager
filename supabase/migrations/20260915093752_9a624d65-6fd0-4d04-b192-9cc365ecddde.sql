-- ============ ENUMS ============
create type public.supplier_type as enum ('airline','gds','visa','hotel','tour_operator','transport','other');
create type public.doc_status as enum ('draft','posted','void','cancelled');
create type public.settlement_status as enum ('unpaid','partial','paid');
create type public.payment_method as enum ('cash','bank','mobile','card','cheque','gateway');
create type public.bill_item_type as enum ('ticket','visa','package','other');

-- ============ SUPPLIERS ============
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid references public.branches(id),
  supplier_code text not null,
  type public.supplier_type not null default 'other',
  name text not null,
  contact_person text,
  phone text,
  phone_alt text,
  email text,
  address text,
  country text,
  opening_balance numeric(18,2) not null default 0 check (opening_balance >= 0),
  credit_limit numeric(18,2) not null default 0 check (credit_limit >= 0),
  notes text,
  status public.party_status not null default 'active',
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, supplier_code)
);
create index suppliers_org_name_idx on public.suppliers (organization_id, name);
create index suppliers_org_type_idx on public.suppliers (organization_id, type);

grant select, insert, update on public.suppliers to authenticated;
grant all on public.suppliers to service_role;
alter table public.suppliers enable row level security;

create policy "suppliers viewable in org" on public.suppliers for select to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.view'));
create policy "suppliers insertable in org" on public.suppliers for insert to authenticated
with check (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));
create policy "suppliers updatable in org" on public.suppliers for update to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.manage'));

create trigger suppliers_touch before update on public.suppliers
for each row execute function public.touch_updated_at();

-- ============ SUPPLIER BILLS ============
create table public.supplier_bills (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid references public.branches(id),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  bill_no text not null,
  bill_date date not null default current_date,
  due_date date,
  reference text,
  subtotal numeric(18,2) not null default 0 check (subtotal >= 0),
  discount numeric(18,2) not null default 0 check (discount >= 0),
  tax numeric(18,2) not null default 0 check (tax >= 0),
  grand_total numeric(18,2) not null default 0 check (grand_total >= 0),
  status public.doc_status not null default 'draft',
  payment_status public.settlement_status not null default 'unpaid',
  notes text,
  journal_entry_id uuid references public.journal_entries(id),
  reversal_entry_id uuid references public.journal_entries(id),
  posted_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, bill_no)
);
create index supplier_bills_org_supplier_idx on public.supplier_bills (organization_id, supplier_id);
create index supplier_bills_org_date_idx on public.supplier_bills (organization_id, bill_date desc);
create index supplier_bills_org_status_idx on public.supplier_bills (organization_id, status, due_date);

create table public.supplier_bill_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  bill_id uuid not null references public.supplier_bills(id) on delete cascade,
  item_type public.bill_item_type not null default 'other',
  ref_table text,
  ref_id uuid,
  description text not null,
  qty numeric(12,2) not null default 1 check (qty > 0),
  unit_cost numeric(18,2) not null default 0 check (unit_cost >= 0),
  total numeric(18,2) not null default 0 check (total >= 0),
  created_at timestamptz not null default now()
);
create index supplier_bill_items_bill_idx on public.supplier_bill_items (bill_id);
-- a ticket (or any source record) can only be billed once per org
create unique index supplier_bill_items_ref_unique
  on public.supplier_bill_items (organization_id, ref_table, ref_id)
  where ref_table is not null and ref_id is not null;

create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid references public.branches(id),
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  payment_no text not null,
  amount numeric(18,2) not null check (amount > 0),
  paid_at date not null default current_date,
  financial_account_id uuid not null references public.financial_accounts(id),
  method public.payment_method not null default 'cash',
  reference text,
  notes text,
  status public.doc_status not null default 'posted',
  journal_entry_id uuid references public.journal_entries(id),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, payment_no)
);
create index supplier_payments_org_supplier_idx on public.supplier_payments (organization_id, supplier_id);
create index supplier_payments_org_date_idx on public.supplier_payments (organization_id, paid_at desc);

create table public.supplier_payment_allocations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  payment_id uuid not null references public.supplier_payments(id) on delete restrict,
  bill_id uuid not null references public.supplier_bills(id) on delete restrict,
  amount numeric(18,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (payment_id, bill_id)
);
create index supplier_payment_allocations_bill_idx on public.supplier_payment_allocations (bill_id);

grant select on public.supplier_bills, public.supplier_bill_items, public.supplier_payments, public.supplier_payment_allocations to authenticated;
grant all on public.supplier_bills, public.supplier_bill_items, public.supplier_payments, public.supplier_payment_allocations to service_role;

alter table public.supplier_bills enable row level security;
alter table public.supplier_bill_items enable row level security;
alter table public.supplier_payments enable row level security;
alter table public.supplier_payment_allocations enable row level security;

create policy "bills viewable in org" on public.supplier_bills for select to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.view'));
create policy "bill items viewable in org" on public.supplier_bill_items for select to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.view'));
create policy "supplier payments viewable in org" on public.supplier_payments for select to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.view'));
create policy "supplier allocations viewable in org" on public.supplier_payment_allocations for select to authenticated
using (organization_id in (select public.current_org_ids())
  and public.has_permission(auth.uid(), organization_id, 'supplier.view'));

-- ============ TICKET -> SUPPLIER LINK ============
alter table public.tickets
  add column supplier_id uuid references public.suppliers(id) on delete restrict,
  add column supplier_bill_id uuid references public.supplier_bills(id);
create index tickets_org_supplier_idx on public.tickets (organization_id, supplier_id);

-- ============ VIEWS ============
create or replace view public.v_supplier_bill_balances
with (security_invoker = true) as
select b.id as bill_id,
       b.organization_id,
       b.supplier_id,
       b.bill_no,
       b.bill_date,
       b.due_date,
       b.grand_total,
       coalesce(a.paid, 0) as paid,
       b.grand_total - coalesce(a.paid, 0) as balance,
       b.status,
       b.payment_status
from public.supplier_bills b
left join (
  select spa.bill_id, sum(spa.amount) as paid
  from public.supplier_payment_allocations spa
  join public.supplier_payments sp on sp.id = spa.payment_id and sp.status = 'posted'
  group by spa.bill_id
) a on a.bill_id = b.id;

create or replace view public.v_supplier_payables
with (security_invoker = true) as
select s.id as supplier_id,
       s.organization_id,
       s.name,
       s.supplier_code,
       coalesce(sum(case when b.status = 'posted' then b.balance else 0 end), 0) as payable
from public.suppliers s
left join public.v_supplier_bill_balances b on b.supplier_id = s.id
group by s.id, s.organization_id, s.name, s.supplier_code;

grant select on public.v_supplier_bill_balances, public.v_supplier_payables to authenticated;

-- ============ HELPERS ============
create or replace function public.account_id_by_code(_org uuid, _code text)
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.accounts where organization_id = _org and code = _code limit 1
$$;
revoke all on function public.account_id_by_code(uuid, text) from anon, public, authenticated;

create or replace function public.recompute_bill_payment_status(_bill_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_total numeric(18,2); v_paid numeric(18,2);
begin
  select grand_total into v_total from public.supplier_bills where id = _bill_id;
  select coalesce(sum(spa.amount),0) into v_paid
  from public.supplier_payment_allocations spa
  join public.supplier_payments sp on sp.id = spa.payment_id and sp.status = 'posted'
  where spa.bill_id = _bill_id;
  update public.supplier_bills set
    payment_status = case when v_paid <= 0 then 'unpaid'
                         when v_paid >= v_total then 'paid'
                         else 'partial' end,
    updated_at = now()
  where id = _bill_id;
end;
$$;
revoke all on function public.recompute_bill_payment_status(uuid) from anon, public, authenticated;

-- ============ CREATE SUPPLIER ============
create or replace function public.create_supplier(
  _org uuid, _name text, _type public.supplier_type default 'other',
  _contact_person text default null, _phone text default null, _email text default null,
  _address text default null, _country text default null,
  _opening_balance numeric default 0, _credit_limit numeric default 0, _notes text default null
) returns uuid language plpgsql security definer set search_path = public as $$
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
grant execute on function public.create_supplier(uuid, text, public.supplier_type, text, text, text, text, text, numeric, numeric, text) to authenticated;

-- ============ CREATE BILL (with items) ============
create or replace function public.create_supplier_bill(
  _org uuid, _supplier_id uuid, _items jsonb,
  _bill_date date default current_date, _due_date date default null,
  _reference text default null, _discount numeric default 0, _tax numeric default 0,
  _notes text default null
) returns uuid language plpgsql security definer set search_path = public as $$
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
grant execute on function public.create_supplier_bill(uuid, uuid, jsonb, date, date, text, numeric, numeric, text) to authenticated;

-- ============ BILL FROM UNBILLED TICKETS ============
create or replace function public.create_supplier_bill_from_tickets(
  _org uuid, _supplier_id uuid, _ticket_ids uuid[],
  _bill_date date default current_date, _due_date date default null, _reference text default null
) returns uuid language plpgsql security definer set search_path = public as $$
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
grant execute on function public.create_supplier_bill_from_tickets(uuid, uuid, uuid[], date, date, text) to authenticated;

-- ============ POST BILL ============
create or replace function public.post_supplier_bill(_org uuid, _bill_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  b public.supplier_bills;
  v_lines jsonb := '[]'::jsonb;
  v_factor numeric;
  v_running numeric(18,2) := 0;
  v_amt numeric(18,2);
  r record;
  v_entry uuid;
  v_rows int;
  v_i int := 0;
  v_count int;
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
    select 1 from public.supplier_bill_items where bill_id = b.id group by item_type
  ) s;

  for r in
    select item_type, sum(total) as amt
    from public.supplier_bill_items where bill_id = b.id
    group by item_type order by item_type
  loop
    v_i := v_i + 1;
    if v_i = v_count then
      v_amt := b.grand_total - v_running;   -- absorb rounding
    else
      v_amt := round(r.amt * v_factor, 2);
    end if;
    v_running := v_running + v_amt;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account_id', public.account_id_by_code(_org,
        case r.item_type when 'ticket' then '5100' when 'visa' then '5200'
                         when 'package' then '5300' else '6990' end),
      'debit', v_amt, 'credit', 0));
  end loop;

  v_lines := v_lines || jsonb_build_array(jsonb_build_object(
    'account_id', public.account_id_by_code(_org,'2100'),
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
grant execute on function public.post_supplier_bill(uuid, uuid) to authenticated;

-- ============ VOID BILL ============
create or replace function public.void_supplier_bill(_org uuid, _bill_id uuid, _reason text default null)
returns uuid language plpgsql security definer set search_path = public as $$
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
grant execute on function public.void_supplier_bill(uuid, uuid, text) to authenticated;

-- ============ SUPPLIER PAYMENT ============
create or replace function public.create_supplier_payment(
  _org uuid, _supplier_id uuid, _amount numeric, _financial_account_id uuid,
  _allocations jsonb default '[]'::jsonb,
  _paid_at date default current_date, _method public.payment_method default 'cash',
  _reference text default null, _notes text default null
) returns uuid language plpgsql security definer set search_path = public as $$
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
grant execute on function public.create_supplier_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text) to authenticated;
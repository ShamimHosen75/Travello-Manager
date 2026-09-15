-- ============ INVOICES ============
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete restrict,
  invoice_no text not null,
  invoice_date date not null default current_date,
  due_date date,
  reference text,
  subtotal numeric(18,2) not null default 0 check (subtotal >= 0),
  discount numeric(18,2) not null default 0 check (discount >= 0),
  tax numeric(18,2) not null default 0 check (tax >= 0),
  grand_total numeric(18,2) not null default 0 check (grand_total >= 0),
  status public.doc_status not null default 'draft',
  payment_status public.settlement_status not null default 'unpaid',
  notes text,
  journal_entry_id uuid references public.journal_entries(id) on delete set null,
  reversal_entry_id uuid references public.journal_entries(id) on delete set null,
  posted_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create unique index invoices_org_no_idx on public.invoices (organization_id, invoice_no);
create index invoices_org_client_idx on public.invoices (organization_id, client_id);
create index invoices_org_status_idx on public.invoices (organization_id, status, payment_status);
create index invoices_org_date_idx on public.invoices (organization_id, invoice_date);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  item_type public.bill_item_type not null default 'other',
  ref_table text,
  ref_id uuid,
  description text not null,
  qty numeric(18,2) not null default 1 check (qty > 0),
  unit_price numeric(18,2) not null default 0 check (unit_price >= 0),
  total numeric(18,2) not null default 0 check (total >= 0),
  created_at timestamptz not null default now()
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id);
create unique index invoice_items_ref_idx on public.invoice_items (organization_id, ref_table, ref_id)
  where ref_id is not null;

create table public.client_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid references public.branches(id) on delete set null,
  client_id uuid not null references public.clients(id) on delete restrict,
  payment_no text not null,
  amount numeric(18,2) not null check (amount > 0),
  received_at date not null default current_date,
  financial_account_id uuid not null references public.financial_accounts(id) on delete restrict,
  method public.payment_method not null default 'cash',
  reference text,
  notes text,
  status public.doc_status not null default 'posted',
  journal_entry_id uuid references public.journal_entries(id) on delete set null,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create unique index client_payments_org_no_idx on public.client_payments (organization_id, payment_no);
create index client_payments_org_client_idx on public.client_payments (organization_id, client_id);
create index client_payments_org_date_idx on public.client_payments (organization_id, received_at);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  payment_id uuid not null references public.client_payments(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(18,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index payment_allocations_payment_idx on public.payment_allocations (payment_id);
create index payment_allocations_invoice_idx on public.payment_allocations (invoice_id);

alter table public.tickets add column invoice_id uuid references public.invoices(id) on delete set null;
alter table public.visa_applications add column invoice_id uuid references public.invoices(id) on delete set null;
create index tickets_org_invoice_idx on public.tickets (organization_id, invoice_id);
create index visa_org_invoice_idx on public.visa_applications (organization_id, invoice_id);

create trigger invoices_touch before update on public.invoices
  for each row execute function public.touch_updated_at();

-- ============ GRANTS + RLS ============
grant select, insert, update on public.invoices to authenticated;
grant all on public.invoices to service_role;
grant select, insert, update on public.invoice_items to authenticated;
grant all on public.invoice_items to service_role;
grant select, insert, update on public.client_payments to authenticated;
grant all on public.client_payments to service_role;
grant select, insert, update on public.payment_allocations to authenticated;
grant all on public.payment_allocations to service_role;

alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.client_payments enable row level security;
alter table public.payment_allocations enable row level security;

create policy "invoices readable by members with invoice.view" on public.invoices
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'invoice.view'));
create policy "invoice items readable by members with invoice.view" on public.invoice_items
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'invoice.view'));
create policy "client payments readable by members with payment.view" on public.client_payments
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'payment.view'));
create policy "allocations readable by members with payment.view" on public.payment_allocations
  for select to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'payment.view'));

-- ============ VIEWS ============
create view public.v_invoice_balances
with (security_invoker = true) as
select i.organization_id, i.id as invoice_id, i.invoice_no, i.client_id, i.invoice_date, i.due_date,
       i.grand_total, i.status, i.payment_status,
       coalesce(p.paid, 0)::numeric(18,2) as paid,
       (i.grand_total - coalesce(p.paid, 0))::numeric(18,2) as balance
from public.invoices i
left join (
  select pa.invoice_id, sum(pa.amount) as paid
  from public.payment_allocations pa
  join public.client_payments cp on cp.id = pa.payment_id and cp.status = 'posted'
  group by pa.invoice_id
) p on p.invoice_id = i.id
where i.status = 'posted';

create view public.v_client_receivables
with (security_invoker = true) as
select l.organization_id, l.party_id as client_id,
       sum(l.debit - l.credit)::numeric(18,2) as receivable
from public.journal_entry_lines l
join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
join public.accounts a on a.id = l.account_id
where l.party_type = 'client' and a.code in ('1400','2300')
group by l.organization_id, l.party_id;

grant select on public.v_invoice_balances to authenticated;
grant select on public.v_client_receivables to authenticated;

-- ============ FUNCTIONS ============
create or replace function public.recompute_invoice_payment_status(_invoice_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_total numeric(18,2); v_paid numeric(18,2);
begin
  select grand_total into v_total from public.invoices where id = _invoice_id;
  select coalesce(sum(pa.amount),0) into v_paid
  from public.payment_allocations pa
  join public.client_payments cp on cp.id = pa.payment_id and cp.status = 'posted'
  where pa.invoice_id = _invoice_id;
  update public.invoices set
    payment_status = case when v_paid <= 0 then 'unpaid'
                         when v_paid >= v_total then 'paid' else 'partial' end,
    updated_at = now()
  where id = _invoice_id;
end;
$$;

create or replace function public.create_invoice(
  _org uuid, _client_id uuid, _items jsonb,
  _invoice_date date default current_date, _due_date date default null,
  _reference text default null, _discount numeric default 0, _tax numeric default 0,
  _notes text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.create_invoice_from_sales(
  _org uuid, _client_id uuid,
  _ticket_ids uuid[] default '{}', _visa_ids uuid[] default '{}',
  _invoice_date date default current_date, _due_date date default null,
  _reference text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_items jsonb := '[]'::jsonb; v_add jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'invoice.create') then
    raise exception 'permission denied: invoice.create';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'item_type','ticket','ref_table','tickets','ref_id', t.id,
           'description', 'Ticket ' || t.ticket_no || coalesce(' / ' || t.pnr, '') ||
                          coalesce(' ' || t.origin || '-' || t.destination, ''),
           'qty', 1, 'unit_price', t.selling_price)), '[]'::jsonb)
    into v_add
  from public.tickets t
  where t.organization_id = _org and t.client_id = _client_id and t.id = any(_ticket_ids)
    and t.invoice_id is null and t.status not in ('void','cancelled');
  v_items := v_items || v_add;

  select coalesce(jsonb_agg(jsonb_build_object(
           'item_type','visa','ref_table','visa_applications','ref_id', v.id,
           'description', 'Visa ' || v.application_no || ' ' || v.country,
           'qty', 1, 'unit_price', v.selling_price)), '[]'::jsonb)
    into v_add
  from public.visa_applications v
  where v.organization_id = _org and v.client_id = _client_id and v.id = any(_visa_ids)
    and v.invoice_id is null and v.status not in ('cancelled');
  v_items := v_items || v_add;

  if jsonb_array_length(v_items) = 0 then
    raise exception 'nothing selected that can still be invoiced';
  end if;

  return public.create_invoice(_org, _client_id, v_items, _invoice_date, _due_date, _reference, 0, 0, null);
end;
$$;

create or replace function public.post_invoice(_org uuid, _invoice_id uuid)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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
    'account_id', public.account_id_by_code(_org,'1400'),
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
      'account_id', public.account_id_by_code(_org,
        case r.item_type when 'ticket' then '4100' when 'visa' then '4200'
                         when 'package' then '4300' else '4900' end),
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

create or replace function public.void_invoice(_org uuid, _invoice_id uuid, _reason text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

create or replace function public.create_client_payment(
  _org uuid, _client_id uuid, _amount numeric, _financial_account_id uuid,
  _allocations jsonb default '[]'::jsonb, _received_at date default current_date,
  _method public.payment_method default 'cash', _reference text default null,
  _notes text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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

revoke all on function public.recompute_invoice_payment_status(uuid) from anon, public, authenticated;
revoke all on function public.create_invoice(uuid, uuid, jsonb, date, date, text, numeric, numeric, text) from anon, public;
revoke all on function public.create_invoice_from_sales(uuid, uuid, uuid[], uuid[], date, date, text) from anon, public;
revoke all on function public.post_invoice(uuid, uuid) from anon, public;
revoke all on function public.void_invoice(uuid, uuid, text) from anon, public;
revoke all on function public.create_client_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text) from anon, public;
grant execute on function public.create_invoice(uuid, uuid, jsonb, date, date, text, numeric, numeric, text) to authenticated;
grant execute on function public.create_invoice_from_sales(uuid, uuid, uuid[], uuid[], date, date, text) to authenticated;
grant execute on function public.post_invoice(uuid, uuid) to authenticated;
grant execute on function public.void_invoice(uuid, uuid, text) to authenticated;
grant execute on function public.create_client_payment(uuid, uuid, numeric, uuid, jsonb, date, public.payment_method, text, text) to authenticated;
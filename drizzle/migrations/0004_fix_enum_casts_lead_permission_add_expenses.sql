-- 0004: fixes found in the full dashboard QA pass (30 Nov 2026), plus the Expenses module.
--
-- 1. create_package() inserted a text CASE result into package_transactions.txn_type
--    (enum package_txn_type). Postgres rejects that, so "New package booking" always
--    failed with: column "txn_type" is of type package_txn_type but expression is of type text.
-- 2. recompute_invoice_payment_status() / recompute_bill_payment_status() had the same
--    problem with payment_status (enum settlement_status). Any client receipt applied to an
--    invoice, or supplier payment applied to a bill, failed, so invoices and bills could
--    never become "partial" or "paid".
-- 3. The marketing_leads write policies checked the permission 'client.manage', which does
--    not exist, so nobody (not even the owner) could change a lead's status. They now use
--    'client.update', like the rest of the client screens.
-- 4. Expenses: record_expense() and list_expenses() back the new Expenses page, and
--    reverse_journal() can now reverse an expense entry.
--
-- Safe to run more than once.

CREATE OR REPLACE FUNCTION public.create_package(_org uuid, _client_id uuid, _title text, _passenger_id uuid DEFAULT NULL::uuid, _supplier_id uuid DEFAULT NULL::uuid, _destination text DEFAULT NULL::text, _package_type text DEFAULT NULL::text, _pax integer DEFAULT 1, _start_date date DEFAULT NULL::date, _end_date date DEFAULT NULL::date, _booking_date date DEFAULT CURRENT_DATE, _hotel_cost numeric DEFAULT 0, _transport_cost numeric DEFAULT 0, _other_cost numeric DEFAULT 0, _supplier_fee numeric DEFAULT 0, _service_charge numeric DEFAULT 0, _discount numeric DEFAULT 0, _direct_expense numeric DEFAULT 0, _selling_price numeric DEFAULT 0, _status package_status DEFAULT 'draft'::package_status, _remarks text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

;

CREATE OR REPLACE FUNCTION public.recompute_invoice_payment_status(_invoice_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

;

CREATE OR REPLACE FUNCTION public.recompute_bill_payment_status(_bill_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

;

-- 3. Lead status changes
drop policy if exists "Client managers insert leads" on public.marketing_leads;
drop policy if exists "Client managers update leads" on public.marketing_leads;
drop policy if exists "Client managers delete leads" on public.marketing_leads;
create policy "Client managers insert leads" on public.marketing_leads for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
              and public.has_permission(auth.uid(), organization_id, 'client.update'));
create policy "Client managers update leads" on public.marketing_leads for update to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'))
  with check (organization_id in (select public.current_org_ids())
              and public.has_permission(auth.uid(), organization_id, 'client.update'));
create policy "Client managers delete leads" on public.marketing_leads for delete to authenticated
  using (organization_id in (select public.current_org_ids())
         and public.has_permission(auth.uid(), organization_id, 'client.update'));

-- 4. Expenses
-- Records money paid out for a running cost (rent, salaries, utilities...):
--   Dr <expense account>   Cr <ledger account of the cash/bank/mobile account it was paid from>
create or replace function public.record_expense(
  _org uuid, _expense_account_id uuid, _financial_account_id uuid, _amount numeric,
  _expense_date date default current_date, _memo text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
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
revoke all on function public.record_expense(uuid, uuid, uuid, numeric, date, text) from anon, public;
grant execute on function public.record_expense(uuid, uuid, uuid, numeric, date, text) to authenticated;

create or replace function public.list_expenses(_org uuid, _from date default null, _to date default null)
returns table (entry_id uuid, entry_no text, entry_date date, memo text, status public.journal_status,
               expense_account_id uuid, expense_account text, paid_from text, amount numeric)
language plpgsql stable security definer set search_path to 'public' as $$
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
revoke all on function public.list_expenses(uuid, date, date) from anon, public;
grant execute on function public.list_expenses(uuid, date, date) to authenticated;

CREATE OR REPLACE FUNCTION public.reverse_journal(_org uuid, _entry_id uuid, _reason text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$

;

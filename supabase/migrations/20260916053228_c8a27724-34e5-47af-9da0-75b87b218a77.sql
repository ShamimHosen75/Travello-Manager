create or replace view public.v_client_ledger with (security_invoker = on) as
with ar as (
  select l.organization_id, l.party_id as client_id,
    sum(case when a.code = '1400' then l.debit - l.credit else 0 end)::numeric(18,2) as due,
    sum(case when a.code = '2300' then l.credit - l.debit else 0 end)::numeric(18,2) as credit
  from public.journal_entry_lines l
  join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'::journal_status
  join public.accounts a on a.id = l.account_id
  where l.party_type = 'client' and a.code in ('1400','2300')
  group by 1, 2
), inv as (
  select organization_id, client_id, count(*)::int as invoice_count, sum(grand_total) as invoiced
  from public.invoices where status = 'posted'::doc_status group by 1, 2
), pay as (
  select organization_id, client_id, count(*)::int as payment_count, sum(amount) as received
  from public.client_payments where status = 'posted'::doc_status group by 1, 2
)
select c.organization_id,
  c.id as client_id,
  c.client_code,
  c.name,
  c.type,
  c.status,
  c.credit_limit,
  coalesce(inv.invoiced, 0)::numeric(18,2) as invoiced,
  coalesce(inv.invoice_count, 0) as invoice_count,
  coalesce(pay.received, 0)::numeric(18,2) as received,
  coalesce(pay.payment_count, 0) as payment_count,
  coalesce(ar.credit, 0)::numeric(18,2) as credit,
  coalesce(ar.due, 0)::numeric(18,2) as due,
  (coalesce(ar.due, 0) - coalesce(ar.credit, 0))::numeric(18,2) as balance
from public.clients c
left join ar on ar.client_id = c.id and ar.organization_id = c.organization_id
left join inv on inv.client_id = c.id and inv.organization_id = c.organization_id
left join pay on pay.client_id = c.id and pay.organization_id = c.organization_id;

create or replace view public.v_supplier_ledger with (security_invoker = on) as
with ap as (
  select l.organization_id, l.party_id as supplier_id,
    sum(case when a.code = '2100' then l.credit - l.debit else 0 end)::numeric(18,2) as due,
    sum(case when a.code = '1500' then l.debit - l.credit else 0 end)::numeric(18,2) as credit
  from public.journal_entry_lines l
  join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'::journal_status
  join public.accounts a on a.id = l.account_id
  where l.party_type = 'supplier' and a.code in ('2100','1500')
  group by 1, 2
), bills as (
  select organization_id, supplier_id, count(*)::int as bill_count, sum(grand_total) as billed
  from public.supplier_bills where status = 'posted'::doc_status group by 1, 2
), pay as (
  select organization_id, supplier_id, count(*)::int as payment_count, sum(amount) as paid
  from public.supplier_payments where status = 'posted'::doc_status group by 1, 2
)
select s.organization_id,
  s.id as supplier_id,
  s.supplier_code,
  s.name,
  s.type,
  s.status,
  s.credit_limit,
  coalesce(bills.billed, 0)::numeric(18,2) as billed,
  coalesce(bills.bill_count, 0) as bill_count,
  coalesce(pay.paid, 0)::numeric(18,2) as paid,
  coalesce(pay.payment_count, 0) as payment_count,
  coalesce(ap.credit, 0)::numeric(18,2) as credit,
  coalesce(ap.due, 0)::numeric(18,2) as due,
  (coalesce(ap.due, 0) - coalesce(ap.credit, 0))::numeric(18,2) as balance
from public.suppliers s
left join ap on ap.supplier_id = s.id and ap.organization_id = s.organization_id
left join bills on bills.supplier_id = s.id and bills.organization_id = s.organization_id
left join pay on pay.supplier_id = s.id and pay.organization_id = s.organization_id;

create or replace view public.v_client_statement with (security_invoker = on) as
select l.organization_id,
  l.party_id as client_id,
  e.id as entry_id,
  e.entry_no,
  e.entry_date,
  e.memo,
  e.source_type,
  e.status,
  a.code as account_code,
  a.name as account_name,
  l.debit,
  l.credit,
  (l.debit - l.credit)::numeric(18,2) as amount
from public.journal_entry_lines l
join public.journal_entries e on e.id = l.entry_id
  and e.status in ('posted'::journal_status, 'reversed'::journal_status)
join public.accounts a on a.id = l.account_id
where l.party_type = 'client' and a.code in ('1400','2300');

create or replace view public.v_supplier_statement with (security_invoker = on) as
select l.organization_id,
  l.party_id as supplier_id,
  e.id as entry_id,
  e.entry_no,
  e.entry_date,
  e.memo,
  e.source_type,
  e.status,
  a.code as account_code,
  a.name as account_name,
  l.debit,
  l.credit,
  (l.credit - l.debit)::numeric(18,2) as amount
from public.journal_entry_lines l
join public.journal_entries e on e.id = l.entry_id
  and e.status in ('posted'::journal_status, 'reversed'::journal_status)
join public.accounts a on a.id = l.account_id
where l.party_type = 'supplier' and a.code in ('2100','1500');

grant select on public.v_client_ledger to authenticated;
grant select on public.v_supplier_ledger to authenticated;
grant select on public.v_client_statement to authenticated;
grant select on public.v_supplier_statement to authenticated;
revoke all on public.v_client_ledger from anon;
revoke all on public.v_supplier_ledger from anon;
revoke all on public.v_client_statement from anon;
revoke all on public.v_supplier_statement from anon;
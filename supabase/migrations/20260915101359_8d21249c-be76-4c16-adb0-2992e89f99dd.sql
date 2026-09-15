-- Visa supplier billing: bill visa applications to the supplier you bought them from
create or replace function public.create_supplier_bill_from_visas(
  _org uuid, _supplier_id uuid, _visa_ids uuid[],
  _bill_date date default current_date, _due_date date default null, _reference text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_items jsonb; v_bill uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'supplier.manage') then
    raise exception 'permission denied: supplier.manage';
  end if;
  select jsonb_agg(jsonb_build_object(
           'item_type','visa','ref_table','visa_applications','ref_id', v.id,
           'description', 'Visa ' || v.application_no || ' ' || v.country ||
                          coalesce(' / ' || v.visa_type, ''),
           'qty', 1, 'unit_cost', v.supplier_cost))
    into v_items
  from public.visa_applications v
  where v.organization_id = _org
    and v.id = any(_visa_ids)
    and v.supplier_bill_id is null
    and v.status <> 'cancelled'
    and v.supplier_cost > 0;

  if v_items is null then raise exception 'no unbilled visa applications selected'; end if;

  v_bill := public.create_supplier_bill(_org, _supplier_id, v_items, _bill_date, _due_date, _reference, 0, 0, null);

  update public.visa_applications v
     set supplier_bill_id = v_bill,
         supplier_id = coalesce(v.supplier_id, _supplier_id),
         updated_at = now()
   from public.supplier_bill_items i
  where i.bill_id = v_bill and i.ref_table = 'visa_applications' and i.ref_id = v.id
    and v.organization_id = _org;

  return v_bill;
end;
$$;

revoke all on function public.create_supplier_bill_from_visas(uuid, uuid, uuid[], date, date, text) from anon, public;
grant execute on function public.create_supplier_bill_from_visas(uuid, uuid, uuid[], date, date, text) to authenticated;

-- Visa ledger: money view of every application (sale, cost, billed, invoiced, received)
create view public.v_visa_ledger
with (security_invoker = true) as
select v.organization_id,
       v.id as application_id,
       v.application_no,
       v.applied_date,
       v.client_id,
       c.name as client_name,
       v.supplier_id,
       s.name as supplier_name,
       v.country,
       v.status,
       v.selling_price,
       v.supplier_cost,
       v.service_charge,
       v.discount,
       v.direct_expense,
       v.profit,
       v.supplier_bill_id,
       sb.bill_no as supplier_bill_no,
       sb.status as supplier_bill_status,
       sb.payment_status as supplier_payment_status,
       v.invoice_id,
       inv.invoice_no,
       inv.status as invoice_status,
       inv.payment_status as client_payment_status,
       coalesce(ib.paid, 0)::numeric(18,2) as client_paid,
       (case when inv.id is null then 0 else coalesce(ib.balance, 0) end)::numeric(18,2) as client_due
from public.visa_applications v
join public.clients c on c.id = v.client_id
left join public.suppliers s on s.id = v.supplier_id
left join public.supplier_bills sb on sb.id = v.supplier_bill_id
left join public.invoices inv on inv.id = v.invoice_id
left join public.v_invoice_balances ib on ib.invoice_id = inv.id;

grant select on public.v_visa_ledger to authenticated;
create or replace function public.dashboard_kpis(_org uuid, _month date default current_date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_start date := date_trunc('month', coalesce(_month, current_date))::date;
  v_end date := (date_trunc('month', coalesce(_month, current_date)) + interval '1 month')::date;
  v_prev_start date := (date_trunc('month', coalesce(_month, current_date)) - interval '1 month')::date;
  v_profit boolean;
  r jsonb := '{}'::jsonb;
  v_t_sales numeric(18,2); v_t_profit numeric(18,2);
  v_tp_sales numeric(18,2); v_tp_profit numeric(18,2);
  v_v_sales numeric(18,2); v_v_profit numeric(18,2);
  v_vp_sales numeric(18,2); v_vp_profit numeric(18,2);
  v_k_sales numeric(18,2); v_k_profit numeric(18,2);
  v_kp_sales numeric(18,2); v_kp_profit numeric(18,2);
  v_payable numeric(18,2); v_cash numeric(18,2); v_receivable numeric(18,2);
  v_pipeline int; v_expiring int; v_upcoming int;
  v_inv_open numeric(18,2); v_inv_overdue numeric(18,2); v_inv_draft int;
  v_uninvoiced int; v_pkg_live int;
begin
  if not public.has_permission(auth.uid(), _org, 'report.view') then
    raise exception 'permission denied: report.view';
  end if;
  v_profit := public.has_permission(auth.uid(), _org, 'report.view_profit');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_t_sales, v_t_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_start and issue_date < v_end and status not in ('void','cancelled');
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_tp_sales, v_tp_profit
  from public.tickets where organization_id = _org
    and issue_date >= v_prev_start and issue_date < v_start and status not in ('void','cancelled');

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_v_sales, v_v_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_start and applied_date < v_end and status <> 'cancelled';
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_vp_sales, v_vp_profit
  from public.visa_applications where organization_id = _org
    and applied_date >= v_prev_start and applied_date < v_start and status <> 'cancelled';

  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_k_sales, v_k_profit
  from public.packages where organization_id = _org
    and booking_date >= v_start and booking_date < v_end and status <> 'cancelled';
  select coalesce(sum(selling_price),0), coalesce(sum(profit),0) into v_kp_sales, v_kp_profit
  from public.packages where organization_id = _org
    and booking_date >= v_prev_start and booking_date < v_start and status <> 'cancelled';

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

  select coalesce(sum(balance),0),
         coalesce(sum(case when due_date is not null and due_date < current_date then balance else 0 end),0)
    into v_inv_open, v_inv_overdue
  from public.v_invoice_balances where organization_id = _org and balance > 0;

  select count(*) into v_inv_draft from public.invoices
   where organization_id = _org and status = 'draft';

  select (select count(*) from public.tickets
           where organization_id = _org and invoice_id is null and status not in ('void','cancelled'))
       + (select count(*) from public.visa_applications
           where organization_id = _org and invoice_id is null and status <> 'cancelled')
       + (select count(*) from public.packages
           where organization_id = _org and invoice_id is null and status <> 'cancelled')
    into v_uninvoiced;

  select count(*) into v_pkg_live from public.packages
   where organization_id = _org and status in ('draft','confirmed','in_progress');

  select count(*) into v_pipeline from public.visa_applications
   where organization_id = _org and status in ('draft','submitted','in_process');

  select count(*) into v_expiring from public.passengers
   where organization_id = _org and is_active and passport_expiry is not null
     and passport_expiry between current_date and (current_date + interval '180 days')::date;

  select count(*) into v_upcoming from public.tickets
   where organization_id = _org and status in ('booked','issued','reissued')
     and departure_date is not null
     and departure_date between current_date and (current_date + interval '14 days')::date;

  r := jsonb_build_object(
    'month_start', v_start,
    'sales', v_t_sales + v_v_sales + v_k_sales,
    'sales_prev', v_tp_sales + v_vp_sales + v_kp_sales,
    'ticket_sales', v_t_sales,
    'visa_sales', v_v_sales,
    'package_sales', v_k_sales,
    'supplier_payable', v_payable,
    'client_receivable', v_receivable,
    'cash_and_bank', v_cash,
    'invoices_outstanding', v_inv_open,
    'invoices_overdue', v_inv_overdue,
    'invoices_draft', v_inv_draft,
    'uninvoiced_sales', v_uninvoiced,
    'packages_live', v_pkg_live,
    'visa_pipeline', v_pipeline,
    'passports_expiring', v_expiring,
    'upcoming_travel', v_upcoming,
    'show_profit', v_profit
  );
  if v_profit then
    r := r || jsonb_build_object(
      'profit', v_t_profit + v_v_profit + v_k_profit,
      'profit_prev', v_tp_profit + v_vp_profit + v_kp_profit,
      'ticket_profit', v_t_profit, 'visa_profit', v_v_profit, 'package_profit', v_k_profit);
  end if;
  return r;
end;
$$;

create or replace function public.dashboard_charts(_org uuid, _months int default 6)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_n int := least(greatest(coalesce(_months,6), 3), 24);
  v_from date := (date_trunc('month', current_date) - make_interval(months => v_n - 1))::date;
  v_profit boolean;
  v_sales jsonb; v_cash jsonb; v_mix jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'report.view') then
    raise exception 'permission denied: report.view';
  end if;
  v_profit := public.has_permission(auth.uid(), _org, 'report.view_profit');

  with months as (
    select generate_series(v_from, date_trunc('month', current_date)::date, interval '1 month')::date as m
  ),
  t as (
    select date_trunc('month', issue_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.tickets
    where organization_id = _org and issue_date >= v_from and status not in ('void','cancelled')
    group by 1
  ),
  v as (
    select date_trunc('month', applied_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.visa_applications
    where organization_id = _org and applied_date >= v_from and status <> 'cancelled'
    group by 1
  ),
  p as (
    select date_trunc('month', booking_date)::date m,
           sum(selling_price) sales, sum(profit) profit
    from public.packages
    where organization_id = _org and booking_date >= v_from and status <> 'cancelled'
    group by 1
  ),
  j as (
    select date_trunc('month', e.entry_date)::date m,
           sum(case when a.type = 'revenue' then l.credit - l.debit else 0 end) income,
           sum(case when a.type in ('cost_of_sales','expense') then l.debit - l.credit else 0 end) expense
    from public.journal_entry_lines l
    join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
    join public.accounts a on a.id = l.account_id
    where l.organization_id = _org and e.entry_date >= v_from
    group by 1
  )
  select jsonb_agg(jsonb_build_object(
           'month', to_char(months.m, 'YYYY-MM-01'),
           'label', to_char(months.m, 'Mon YY'),
           'ticket_sales', coalesce(t.sales,0),
           'visa_sales', coalesce(v.sales,0),
           'package_sales', coalesce(p.sales,0),
           'sales', coalesce(t.sales,0) + coalesce(v.sales,0) + coalesce(p.sales,0),
           'ticket_profit', case when v_profit then coalesce(t.profit,0) else null end,
           'visa_profit', case when v_profit then coalesce(v.profit,0) else null end,
           'package_profit', case when v_profit then coalesce(p.profit,0) else null end,
           'profit', case when v_profit then coalesce(t.profit,0) + coalesce(v.profit,0) + coalesce(p.profit,0) else null end,
           'income', coalesce(j.income,0),
           'expense', coalesce(j.expense,0),
           'net', coalesce(j.income,0) - coalesce(j.expense,0)
         ) order by months.m)
    into v_sales
  from months
  left join t on t.m = months.m
  left join v on v.m = months.m
  left join p on p.m = months.m
  left join j on j.m = months.m;

  select jsonb_agg(jsonb_build_object('name', a.name, 'code', a.code,
           'amount', s.amount) order by s.amount desc)
    into v_cash
  from (
    select l.account_id, sum(l.debit - l.credit)::numeric(18,2) amount
    from public.journal_entry_lines l
    join public.journal_entries e on e.id = l.entry_id and e.status = 'posted'
    join public.accounts a2 on a2.id = l.account_id
    where l.organization_id = _org and a2.type in ('cost_of_sales','expense')
      and e.entry_date >= v_from
    group by l.account_id
    having sum(l.debit - l.credit) > 0
  ) s join public.accounts a on a.id = s.account_id;

  select jsonb_build_object(
      'ticket', coalesce((select sum(selling_price) from public.tickets
         where organization_id = _org and issue_date >= v_from and status not in ('void','cancelled')),0),
      'visa', coalesce((select sum(selling_price) from public.visa_applications
         where organization_id = _org and applied_date >= v_from and status <> 'cancelled'),0),
      'package', coalesce((select sum(selling_price) from public.packages
         where organization_id = _org and booking_date >= v_from and status <> 'cancelled'),0))
    into v_mix;

  return jsonb_build_object(
    'from', v_from,
    'months', coalesce(v_sales, '[]'::jsonb),
    'expense_breakdown', coalesce(v_cash, '[]'::jsonb),
    'sales_mix', v_mix,
    'show_profit', v_profit);
end;
$$;

revoke all on function public.dashboard_charts(uuid, int) from anon, public;
grant execute on function public.dashboard_charts(uuid, int) to authenticated;
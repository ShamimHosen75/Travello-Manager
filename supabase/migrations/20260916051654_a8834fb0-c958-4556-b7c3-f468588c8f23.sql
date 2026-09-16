create or replace function public.mapping_expected_type(_key text)
returns account_type
language sql
immutable
set search_path = public
as $$
  select case _key
    when 'ar' then 'asset'::account_type
    when 'customer_advance' then 'liability'::account_type
    when 'ap' then 'liability'::account_type
    when 'supplier_advance' then 'asset'::account_type
    when 'tax' then 'liability'::account_type
    when 'revenue_ticket' then 'revenue'::account_type
    when 'revenue_visa' then 'revenue'::account_type
    when 'revenue_package' then 'revenue'::account_type
    when 'revenue_other' then 'revenue'::account_type
    when 'cos_ticket' then 'cost_of_sales'::account_type
    when 'cos_visa' then 'cost_of_sales'::account_type
    when 'cos_package' then 'cost_of_sales'::account_type
    when 'cos_other' then 'cost_of_sales'::account_type
  end;
$$;
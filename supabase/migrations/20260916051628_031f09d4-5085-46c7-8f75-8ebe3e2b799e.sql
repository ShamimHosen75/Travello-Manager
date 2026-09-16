create table public.account_mappings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  mapping_key text not null,
  account_id uuid not null references public.accounts(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (organization_id, mapping_key)
);

grant select, insert, update, delete on public.account_mappings to authenticated;
grant all on public.account_mappings to service_role;
alter table public.account_mappings enable row level security;

create policy "members read account mappings" on public.account_mappings
  for select to authenticated
  using (organization_id in (select public.current_org_ids()));
create policy "settings managers add account mappings" on public.account_mappings
  for insert to authenticated
  with check (organization_id in (select public.current_org_ids())
    and public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers change account mappings" on public.account_mappings
  for update to authenticated
  using (organization_id in (select public.current_org_ids())
    and public.has_permission(auth.uid(), organization_id, 'settings.manage'))
  with check (organization_id in (select public.current_org_ids()));

create trigger touch_account_mappings before update on public.account_mappings
  for each row execute function public.touch_updated_at();

-- resolve a posting account: org mapping first, seeded code as fallback
create or replace function public.mapped_account(_org uuid, _key text, _fallback_code text)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select m.account_id from public.account_mappings m
      join public.accounts a on a.id = m.account_id
      where m.organization_id = _org and m.mapping_key = _key and a.is_active),
    public.account_id_by_code(_org, _fallback_code));
$$;

revoke all on function public.mapped_account(uuid, text, text) from public, anon;
grant execute on function public.mapped_account(uuid, text, text) to authenticated;

-- expected account type per mapping key
create or replace function public.mapping_expected_type(_key text)
returns account_type
language sql
immutable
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

create or replace function public.set_account_mapping(_org uuid, _key text, _account_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_expected account_type; v_type account_type; v_id uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  v_expected := public.mapping_expected_type(_key);
  if v_expected is null then raise exception 'unknown posting role: %', _key; end if;
  select type into v_type from public.accounts
   where id = _account_id and organization_id = _org and is_active;
  if v_type is null then raise exception 'account not found in organization'; end if;
  if v_type <> v_expected and not (_key like 'cos_%' and v_type = 'expense') then
    raise exception 'account type % does not fit posting role %', v_type, _key;
  end if;

  insert into public.account_mappings (organization_id, mapping_key, account_id)
  values (_org, _key, _account_id)
  on conflict (organization_id, mapping_key)
    do update set account_id = excluded.account_id, updated_at = now()
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'account_mapping.set', 'account_mappings', v_id,
          jsonb_build_object('mapping_key', _key, 'account_id', _account_id));
  return v_id;
end;
$$;

revoke all on function public.set_account_mapping(uuid, text, uuid) from public, anon;
grant execute on function public.set_account_mapping(uuid, text, uuid) to authenticated;

create or replace function public.create_account(
  _org uuid, _code text, _name text, _type account_type,
  _parent_id uuid default null, _currency char(3) default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  if coalesce(trim(_code),'') = '' then raise exception 'account code is required'; end if;
  if coalesce(trim(_name),'') = '' then raise exception 'account name is required'; end if;
  if exists (select 1 from public.accounts where organization_id = _org and code = trim(_code)) then
    raise exception 'account code % already exists', trim(_code);
  end if;
  if _parent_id is not null and not exists (
      select 1 from public.accounts where id = _parent_id and organization_id = _org) then
    raise exception 'parent account not found in organization';
  end if;

  insert into public.accounts (organization_id, code, name, type, parent_id, currency, is_system, is_active)
  values (_org, trim(_code), trim(_name), _type, _parent_id, _currency, false, true)
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'account.create', 'accounts', v_id,
          jsonb_build_object('code', trim(_code), 'name', trim(_name), 'type', _type));
  return v_id;
end;
$$;

revoke all on function public.create_account(uuid, text, text, account_type, uuid, char) from public, anon;
grant execute on function public.create_account(uuid, text, text, account_type, uuid, char) to authenticated;

create or replace function public.update_account(
  _org uuid, _account_id uuid, _name text default null, _code text default null,
  _parent_id uuid default null, _is_active boolean default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare a public.accounts;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  select * into a from public.accounts where id = _account_id and organization_id = _org for update;
  if a.id is null then raise exception 'account not found'; end if;

  if _code is not null and trim(_code) <> a.code then
    if a.is_system then raise exception 'built-in account codes cannot be changed'; end if;
    if exists (select 1 from public.accounts where organization_id = _org and code = trim(_code)) then
      raise exception 'account code % already exists', trim(_code);
    end if;
  end if;
  if _is_active is false then
    if a.is_system then raise exception 'built-in accounts cannot be deactivated'; end if;
    if exists (select 1 from public.account_mappings where organization_id = _org and account_id = a.id) then
      raise exception 'account is still assigned to a posting role';
    end if;
    if exists (select 1 from public.financial_accounts where organization_id = _org and account_id = a.id and is_active) then
      raise exception 'account is still linked to a cash, bank or mobile account';
    end if;
  end if;
  if _parent_id is not null then
    if _parent_id = a.id then raise exception 'an account cannot be its own parent'; end if;
    if not exists (select 1 from public.accounts where id = _parent_id and organization_id = _org) then
      raise exception 'parent account not found in organization';
    end if;
  end if;

  update public.accounts set
    name = coalesce(nullif(trim(_name),''), name),
    code = case when _code is not null and not a.is_system then trim(_code) else code end,
    parent_id = coalesce(_parent_id, parent_id),
    is_active = coalesce(_is_active, is_active)
  where id = a.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'account.update', 'accounts', a.id,
          to_jsonb(a), jsonb_build_object('name', _name, 'code', _code, 'is_active', _is_active));
  return a.id;
end;
$$;

revoke all on function public.update_account(uuid, uuid, text, text, uuid, boolean) from public, anon;
grant execute on function public.update_account(uuid, uuid, text, text, uuid, boolean) to authenticated;

create or replace function public.create_financial_account(
  _org uuid, _name text, _kind financial_account_kind, _account_id uuid,
  _bank_name text default null, _account_no text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid; v_type account_type;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  if coalesce(trim(_name),'') = '' then raise exception 'account name is required'; end if;
  select type into v_type from public.accounts
   where id = _account_id and organization_id = _org and is_active;
  if v_type is null then raise exception 'ledger account not found in organization'; end if;
  if v_type <> 'asset' then raise exception 'cash, bank and mobile accounts must map to an asset account'; end if;

  insert into public.financial_accounts (organization_id, name, kind, account_id, bank_name, account_no)
  values (_org, trim(_name), _kind, _account_id, nullif(trim(_bank_name),''), nullif(trim(_account_no),''))
  returning id into v_id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'financial_account.create', 'financial_accounts', v_id,
          jsonb_build_object('name', trim(_name), 'kind', _kind, 'account_id', _account_id));
  return v_id;
end;
$$;

revoke all on function public.create_financial_account(uuid, text, financial_account_kind, uuid, text, text) from public, anon;
grant execute on function public.create_financial_account(uuid, text, financial_account_kind, uuid, text, text) to authenticated;

create or replace function public.update_financial_account(
  _org uuid, _financial_account_id uuid, _name text default null, _account_id uuid default null,
  _bank_name text default null, _account_no text default null, _is_active boolean default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare f public.financial_accounts; v_type account_type;
begin
  if not public.has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'permission denied: settings.manage';
  end if;
  select * into f from public.financial_accounts
   where id = _financial_account_id and organization_id = _org for update;
  if f.id is null then raise exception 'financial account not found'; end if;

  if _account_id is not null then
    select type into v_type from public.accounts
     where id = _account_id and organization_id = _org and is_active;
    if v_type is null then raise exception 'ledger account not found in organization'; end if;
    if v_type <> 'asset' then raise exception 'cash, bank and mobile accounts must map to an asset account'; end if;
  end if;

  update public.financial_accounts set
    name = coalesce(nullif(trim(_name),''), name),
    account_id = coalesce(_account_id, account_id),
    bank_name = coalesce(nullif(trim(_bank_name),''), bank_name),
    account_no = coalesce(nullif(trim(_account_no),''), account_no),
    is_active = coalesce(_is_active, is_active),
    updated_at = now()
  where id = f.id;

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (_org, auth.uid(), 'financial_account.update', 'financial_accounts', f.id,
          to_jsonb(f), jsonb_build_object('name', _name, 'account_id', _account_id, 'is_active', _is_active));
  return f.id;
end;
$$;

revoke all on function public.update_financial_account(uuid, uuid, text, uuid, text, text, boolean) from public, anon;
grant execute on function public.update_financial_account(uuid, uuid, text, uuid, text, text, boolean) to authenticated;

-- postings now resolve accounts through the org's mapping
create or replace function public.post_invoice(_org uuid, _invoice_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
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
    'account_id', public.mapped_account(_org, 'ar', '1400'),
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
      'account_id', case r.item_type
        when 'ticket' then public.mapped_account(_org,'revenue_ticket','4100')
        when 'visa' then public.mapped_account(_org,'revenue_visa','4200')
        when 'package' then public.mapped_account(_org,'revenue_package','4300')
        else public.mapped_account(_org,'revenue_other','4900') end,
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

create or replace function public.post_supplier_bill(_org uuid, _bill_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.supplier_bills; v_lines jsonb := '[]'::jsonb; v_factor numeric;
  v_running numeric(18,2) := 0; v_amt numeric(18,2); r record; v_entry uuid;
  v_i int := 0; v_count int;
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
    select 1 from public.supplier_bill_items where bill_id = b.id group by item_type) s;

  for r in
    select item_type, sum(total) as amt
    from public.supplier_bill_items where bill_id = b.id
    group by item_type order by item_type
  loop
    v_i := v_i + 1;
    if v_i = v_count then v_amt := b.grand_total - v_running;
    else v_amt := round(r.amt * v_factor, 2); end if;
    v_running := v_running + v_amt;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'account_id', case r.item_type
        when 'ticket' then public.mapped_account(_org,'cos_ticket','5100')
        when 'visa' then public.mapped_account(_org,'cos_visa','5200')
        when 'package' then public.mapped_account(_org,'cos_package','5300')
        else public.mapped_account(_org,'cos_other','6990') end,
      'debit', v_amt, 'credit', 0));
  end loop;

  v_lines := v_lines || jsonb_build_array(jsonb_build_object(
    'account_id', public.mapped_account(_org,'ap','2100'),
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
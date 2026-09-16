-- Ledger view: every journal line with its account and entry context.
create or replace view public.v_journal_lines with (security_invoker = true) as
select
  l.id                     as line_id,
  l.organization_id,
  l.entry_id,
  e.entry_no,
  e.entry_date,
  e.memo,
  e.source_type,
  e.source_id,
  e.status,
  e.reversed_by_entry_id,
  e.posted_at,
  l.account_id,
  a.code                   as account_code,
  a.name                   as account_name,
  a.type                   as account_type,
  l.debit,
  l.credit,
  l.party_type,
  l.party_id,
  l.memo                   as line_memo
from public.journal_entry_lines l
join public.journal_entries e on e.id = l.entry_id
join public.accounts a on a.id = l.account_id;

grant select on public.v_journal_lines to authenticated;

-- Manual journal entry
create or replace function public.create_manual_journal(
  _org uuid,
  _entry_date date,
  _memo text,
  _lines jsonb
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  l jsonb;
  v_acc uuid;
  v_debit numeric(18,2);
  v_credit numeric(18,2);
  v_entry uuid;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;
  if _entry_date is null then
    raise exception 'entry date is required';
  end if;

  for l in select * from jsonb_array_elements(coalesce(_lines, '[]'::jsonb)) loop
    v_acc := nullif(l->>'account_id','')::uuid;
    v_debit := round(coalesce((l->>'debit')::numeric, 0), 2);
    v_credit := round(coalesce((l->>'credit')::numeric, 0), 2);

    if v_acc is null then
      raise exception 'every line needs an account';
    end if;
    if not exists (select 1 from public.accounts where id = v_acc and organization_id = _org and is_active) then
      raise exception 'account does not belong to this organization or is inactive';
    end if;
    if v_debit < 0 or v_credit < 0 then
      raise exception 'amounts must not be negative';
    end if;
    if v_debit > 0 and v_credit > 0 then
      raise exception 'a line may be either debit or credit, not both';
    end if;
    if v_debit = 0 and v_credit = 0 then
      raise exception 'a line must have an amount';
    end if;
  end loop;

  v_entry := public.post_journal(_org, _entry_date, 'manual', null, nullif(_memo,''), _lines);

  insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'journal.manual_post', 'journal_entries', v_entry,
          jsonb_build_object('entry_date', _entry_date, 'memo', _memo, 'lines', _lines));

  return v_entry;
end;
$$;

revoke all on function public.create_manual_journal(uuid, date, text, jsonb) from public, anon;
grant execute on function public.create_manual_journal(uuid, date, text, jsonb) to authenticated;

-- Reversal of a manual journal entry
create or replace function public.reverse_journal(
  _org uuid,
  _entry_id uuid,
  _reason text default null
) returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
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
  if coalesce(e.source_type, 'manual') <> 'manual' then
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
$$;

revoke all on function public.reverse_journal(uuid, uuid, text) from public, anon;
grant execute on function public.reverse_journal(uuid, uuid, text) to authenticated;
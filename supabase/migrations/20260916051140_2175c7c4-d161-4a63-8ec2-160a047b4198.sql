create or replace function public.post_journal(_org uuid, _entry_date date, _source_type text, _source_id uuid, _memo text, _lines jsonb)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_entry uuid;
  v_no text;
  v_debit numeric(18,2) := 0;
  v_credit numeric(18,2) := 0;
  v_count int := 0;
  v_line jsonb;
begin
  if not public.has_permission(auth.uid(), _org, 'accounting.post') then
    raise exception 'permission denied: accounting.post';
  end if;

  for v_line in select value from jsonb_array_elements(_lines) loop
    v_debit := v_debit + coalesce((v_line->>'debit')::numeric, 0);
    v_credit := v_credit + coalesce((v_line->>'credit')::numeric, 0);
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
  select _org, v_entry, (ln.value->>'account_id')::uuid,
         coalesce((ln.value->>'debit')::numeric, 0), coalesce((ln.value->>'credit')::numeric, 0),
         ln.value->>'party_type', nullif(ln.value->>'party_id','')::uuid, ln.value->>'memo'
  from jsonb_array_elements(_lines) ln;

  return v_entry;
end;
$function$;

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
  v_line jsonb;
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

  for v_line in select value from jsonb_array_elements(coalesce(_lines, '[]'::jsonb)) loop
    v_acc := nullif(v_line->>'account_id','')::uuid;
    v_debit := round(coalesce((v_line->>'debit')::numeric, 0), 2);
    v_credit := round(coalesce((v_line->>'credit')::numeric, 0), 2);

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
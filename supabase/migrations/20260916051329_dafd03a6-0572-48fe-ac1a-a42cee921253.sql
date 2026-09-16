create or replace view public.v_trial_balance with (security_invoker = true) as
 SELECT l.organization_id,
    a.id AS account_id,
    a.code,
    a.name,
    a.type,
    sum(l.debit) AS total_debit,
    sum(l.credit) AS total_credit,
    sum(l.debit) - sum(l.credit) AS balance
   FROM journal_entry_lines l
     JOIN accounts a ON a.id = l.account_id
     JOIN journal_entries e ON e.id = l.entry_id
  WHERE e.status in ('posted'::journal_status, 'reversed'::journal_status)
  GROUP BY l.organization_id, a.id, a.code, a.name, a.type;
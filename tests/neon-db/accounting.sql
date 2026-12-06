-- Financial posting, numbering and reversal on Neon (Org B, owner B).
\pset tuples_only on
\pset format unaligned
\set QUIET on
set role authenticated;
select public._as('00000000-0000-0000-0000-00000000000b');
insert into public._t values ('f_client', public.create_client(public._id('orgB'), 'Ledger Client'));
insert into public._t values ('f_t1', public.create_ticket_quick(public._id('orgB'), public._id('f_client'), null, 'PNR-F1', 'Air', 'DAC', 'KUL', 'oneway', null, 1000, 100, 0, 1200));
insert into public._t values ('f_t2', public.create_ticket_quick(public._id('orgB'), public._id('f_client'), null, 'PNR-F2', 'Air', 'DAC', 'BKK', 'oneway', null, 500, 50, 0, 600));
insert into public._t values ('f_inv1', public.create_invoice_from_sales(public._id('orgB'), public._id('f_client'), array[public._id('f_t1')]));
insert into public._t values ('f_inv2', public.create_invoice_from_sales(public._id('orgB'), public._id('f_client'), array[public._id('f_t2')]));

-- Posting
select 'post invoice 1 = ' || (public.post_invoice(public._id('orgB'), public._id('f_inv1')) is not null);
select 'post invoice 2 = ' || (public.post_invoice(public._id('orgB'), public._id('f_inv2')) is not null);
select 'invoice 1 status = ' || status from public.invoices where id = public._id('f_inv1');
select 'invoice 1 total = ' || grand_total from public.invoices where id = public._id('f_inv1');
select 'post invoice 1 twice = ' || public._try(format('select public.post_invoice(%L, %L)', public._id('orgB'), public._id('f_inv1')));
insert into public._t select 'f_j1', journal_entry_id from public.invoices where id = public._id('f_inv1');
select 'invoice 1 journal balanced = ' || (sum(debit) = sum(credit) and sum(debit) = 1200) from public.journal_entry_lines where entry_id = public._id('f_j1');
select 'invoice numbers distinct = ' || (count(distinct invoice_no) = 2) from public.invoices where id in (public._id('f_inv1'), public._id('f_inv2'));
select 'journal numbers distinct = ' || (count(distinct entry_no) = count(*)) from public.journal_entries where organization_id = public._id('orgB');
select 'audit log for posting = ' || (count(*) > 0) from public.audit_logs where organization_id = public._id('orgB') and entity_id = public._id('f_inv1');

-- Void (reversal) keeps the original entry and adds a mirror entry
select 'void invoice 1 = ' || (public.void_invoice(public._id('orgB'), public._id('f_inv1'), 'test') is not null);
select 'invoice 1 status after void = ' || status from public.invoices where id = public._id('f_inv1');
select 'original journal kept, marked reversed = ' || status from public.journal_entries where id = public._id('f_j1');
select 'reversal mirrors original = ' || (
  (select sum(debit) from public.journal_entry_lines l join public.journal_entries j on j.id = l.entry_id where j.id = (select reversal_entry_id from public.invoices where id = public._id('f_inv1')))
  = (select sum(credit) from public.journal_entry_lines where entry_id = public._id('f_j1')));
select 'void invoice 1 twice = ' || public._try(format('select public.void_invoice(%L, %L)', public._id('orgB'), public._id('f_inv1')));
select 'reverse a document journal directly = ' || public._try(format('select public.reverse_journal(%L, %L)', public._id('orgB'), public._id('f_j1')));

-- Manual journal: unbalanced refused, balanced posted, then reversed once
insert into public._t select 'f_acc1', id from public.accounts where organization_id = public._id('orgB') and type = 'asset' order by code limit 1;
insert into public._t select 'f_acc2', id from public.accounts where organization_id = public._id('orgB') and type = 'equity' order by code limit 1;
select 'unbalanced manual journal = ' || public._try(format(
  'select public.create_manual_journal(%L, current_date, %L, %L::jsonb)', public._id('orgB'), 'bad',
  json_build_array(json_build_object('account_id', public._id('f_acc1'), 'debit', 100), json_build_object('account_id', public._id('f_acc2'), 'credit', 90))));
insert into public._t values ('f_mj', public.create_manual_journal(public._id('orgB'), current_date, 'capital',
  json_build_array(json_build_object('account_id', public._id('f_acc1'), 'debit', 500), json_build_object('account_id', public._id('f_acc2'), 'credit', 500))::jsonb));
select 'reverse manual journal = ' || (public.reverse_journal(public._id('orgB'), public._id('f_mj'), 'mistake') is not null);
select 'reverse manual journal twice = ' || public._try(format('select public.reverse_journal(%L, %L)', public._id('orgB'), public._id('f_mj')));

-- Books still balance
select 'all journals balanced = ' || bool_and(d = c) from (
  select sum(debit) d, sum(credit) c from public.journal_entry_lines where organization_id = public._id('orgB') group by entry_id) s;
select 'trial balance nets to zero = ' || (sum(debit) - sum(credit) = 0) from public.journal_entry_lines where organization_id = public._id('orgB');

-- Without accounting.post the posting RPC refuses (Org A's R has it; a viewer does not)
reset role;
update public.org_members set role_id = (select id from public.roles where organization_id = public._id('orgA') and slug = 'viewer')
where user_id = '00000000-0000-0000-0000-00000000000e';
set role authenticated;
select public._as('00000000-0000-0000-0000-00000000000e');
select 'viewer manual journal = ' || public._try(format(
  'select public.create_manual_journal(%L, current_date, %L, %L::jsonb)', public._id('orgA'), 'x',
  json_build_array(json_build_object('account_id', public._id('f_acc1'), 'debit', 1), json_build_object('account_id', public._id('f_acc2'), 'credit', 1))));
reset role;

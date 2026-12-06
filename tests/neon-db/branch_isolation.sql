-- Branch isolation inside Org A. R works in North, S in South, M (no branch)
-- and A (owner, branch.all_access) see every branch.
\pset tuples_only on
\pset format unaligned
\set QUIET on
set role authenticated;

-- Head office (unrestricted owner) creates a shared client and a head-office ticket.
select public._as('00000000-0000-0000-0000-00000000000a');
insert into public._t values ('b_hqClient', public.create_client(public._id('orgA'), 'HQ Client'));
insert into public._t values ('b_hqTicket', public.create_ticket_quick(public._id('orgA'), public._id('b_hqClient'), null, 'PNR-HQ', 'Air', 'DAC', 'CXB', 'oneway', null, 100, 10, 0, 120));
select 'HQ client branch is shared (null) = ' || (branch_id is null) from public.clients where id = public._id('b_hqClient');
select 'HQ ticket branch is head office (null) = ' || (branch_id is null) from public.tickets where id = public._id('b_hqTicket');

-- R (North) creates a client and a ticket: both are stamped with North.
select public._as('00000000-0000-0000-0000-00000000000c');
insert into public._t values ('b_nClient', public.create_client(public._id('orgA'), 'North Client'));
insert into public._t values ('b_nTicket', public.create_ticket_quick(public._id('orgA'), public._id('b_hqClient'), null, 'PNR-N', 'Air', 'DAC', 'CGP', 'oneway', null, 200, 20, 0, 240));
select 'R client stamped North = ' || (branch_id = public._id('north')) from public.clients where id = public._id('b_nClient');
select 'R ticket stamped North = ' || (branch_id = public._id('north')) from public.tickets where id = public._id('b_nTicket');
select 'R sees shared HQ client = ' || count(*) from public.clients where id = public._id('b_hqClient');
select 'R sees head-office ticket = ' || count(*) from public.tickets where id = public._id('b_hqTicket');
select 'R sees own ticket = ' || count(*) from public.tickets where id = public._id('b_nTicket');
select 'R voids head-office ticket = ' || public._try(format('select public.ticket_lifecycle_action(%L, %L, %L)', public._id('orgA'), public._id('b_hqTicket'), 'void'));
select 'R invoices head-office ticket = ' || public._try(format('select public.create_invoice_from_sales(%L, %L, array[%L]::uuid[])', public._id('orgA'), public._id('b_hqClient'), public._id('b_hqTicket')));

insert into public._t values ('b_nTicket2', public.create_ticket_quick(public._id('orgA'), public._id('b_nClient'), null, 'PNR-N2', 'Air', 'DAC', 'SPD', 'oneway', null, 50, 5, 0, 60));
select 'R voids own North ticket = ' || public._try(format('select public.ticket_lifecycle_action(%L, %L, %L)', public._id('orgA'), public._id('b_nTicket2'), 'void'));

-- R invoices and posts the North ticket: the journal entry is North's.
insert into public._t values ('b_nInvoice', public.create_invoice_from_sales(public._id('orgA'), public._id('b_hqClient'), array[public._id('b_nTicket')]));
select 'R posts North invoice = ' || (public.post_invoice(public._id('orgA'), public._id('b_nInvoice')) is not null);
select 'North invoice stamped North = ' || (branch_id = public._id('north')) from public.invoices where id = public._id('b_nInvoice');
select 'North journal stamped North = ' || (j.branch_id = public._id('north')) from public.invoices i join public.journal_entries j on j.id = i.journal_entry_id where i.id = public._id('b_nInvoice');
insert into public._t select 'b_nJournal', journal_entry_id from public.invoices where id = public._id('b_nInvoice');
select 'R sees North journal lines = ' || (count(*) > 0) from public.journal_entry_lines where entry_id = public._id('b_nJournal');
select 'R adds passenger to shared client = ' || public._try(format('insert into public.passengers (organization_id, client_id, full_name) values (%L, %L, %L)', public._id('orgA'), public._id('b_hqClient'), 'Pax N'));

-- S (South) sees nothing of North and cannot act on it.
select public._as('00000000-0000-0000-0000-00000000000d');
select 'S sees North client = ' || count(*) from public.clients where id = public._id('b_nClient');
select 'S sees North ticket = ' || count(*) from public.tickets where id = public._id('b_nTicket');
select 'S sees North invoice = ' || count(*) from public.invoices where id = public._id('b_nInvoice');
select 'S sees North journal = ' || count(*) from public.journal_entries where id = public._id('b_nJournal');
select 'S sees North journal lines = ' || count(*) from public.journal_entry_lines where entry_id = public._id('b_nJournal');
select 'S sees North rows in v_journal_lines = ' || count(*) from public.v_journal_lines where entry_id = public._id('b_nJournal');
select 'S sees North ticket transactions = ' || count(*) from public.ticket_transactions where ticket_id = public._id('b_nTicket');
select 'S sees shared HQ client = ' || count(*) from public.clients where id = public._id('b_hqClient');
select 'S voids North invoice = ' || public._try(format('select public.void_invoice(%L, %L, %L)', public._id('orgA'), public._id('b_nInvoice'), 'x'));
select 'S voids North ticket = ' || public._try(format('select public.ticket_lifecycle_action(%L, %L, %L)', public._id('orgA'), public._id('b_nTicket'), 'void'));
select 'S adds passenger to North client = ' || public._try(format('insert into public.passengers (organization_id, client_id, full_name) values (%L, %L, %L)', public._id('orgA'), public._id('b_nClient'), 'Pax S'));
select 'S dashboard runs = ' || public._try(format('select public.dashboard_kpis(%L)', public._id('orgA')));

-- M (no branch) and A (owner) see every branch.
select public._as('00000000-0000-0000-0000-00000000000e');
select 'M sees North ticket = ' || count(*) from public.tickets where id = public._id('b_nTicket');
select 'M sees head-office ticket = ' || count(*) from public.tickets where id = public._id('b_hqTicket');
select public._as('00000000-0000-0000-0000-00000000000a');
select 'A sees North journal = ' || count(*) from public.journal_entries where id = public._id('b_nJournal');

-- Moving R to South (set_member_branch) changes what R sees.
select 'A moves R to South = ' || public._try(format('select public.set_member_branch(%L, (select id from public.org_members where user_id = %L), %L)', public._id('orgA'), '00000000-0000-0000-0000-00000000000c', public._id('south')));
select public._as('00000000-0000-0000-0000-00000000000c');
select 'R (now South) sees North ticket = ' || count(*) from public.tickets where id = public._id('b_nTicket');
reset role;

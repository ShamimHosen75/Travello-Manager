-- Tenant isolation on Neon: users of Org B must never read or change Org A.
\pset tuples_only on
\pset format unaligned
\set QUIET on
set role authenticated;
select public._as('00000000-0000-0000-0000-00000000000a');
insert into public._t values ('t_clientA', public.create_client(public._id('orgA'), 'Tenant Client'));
insert into public._t values ('t_ticketA', public.create_ticket_quick(public._id('orgA'), public._id('t_clientA'), null, 'PNR-T', 'Air', 'DAC', 'DXB', 'oneway', null, 100, 10, 0, 120));
select 'A sees own organizations = ' || count(*) from public.organizations;

-- B reads every table and view that has organization_id, filtered to Org A.
select public._as('00000000-0000-0000-0000-00000000000b');
select 'B reads Org A rows in: ' || public._org_leaks(public._id('orgA'));
select 'B sees organizations = ' || count(*) from public.organizations;
select 'B learns A has client.create = ' || public.has_permission('00000000-0000-0000-0000-00000000000a', public._id('orgA'), 'client.create');
select 'B create_client in Org A = ' || public._try(format('select public.create_client(%L, %L)', public._id('orgA'), 'Intruder'));
select 'B create_ticket in Org A = ' || public._try(format('select public.create_ticket_quick(%L, %L)', public._id('orgA'), public._id('t_clientA')));
select 'B adds passenger to Org A client = ' || public._try(format('insert into public.passengers (organization_id, client_id, full_name) values (%L, %L, %L)', public._id('orgA'), public._id('t_clientA'), 'X'));
select 'B adds passenger to Org A client via Org B = ' || public._try(format('insert into public.passengers (organization_id, client_id, full_name) values (%L, %L, %L)', public._id('orgB'), public._id('t_clientA'), 'X'));
with u as (update public.organizations set name = 'pwned' where id = public._id('orgA') returning 1)
select 'B renames Org A rows = ' || count(*) from u;
select 'B dashboard_kpis for Org A = ' || public._try(format('select public.dashboard_kpis(%L)', public._id('orgA')));

-- Financial tables are RPC-only for everyone.
select public._as('00000000-0000-0000-0000-00000000000a');
select 'A direct insert into invoices = ' || public._try(format('insert into public.invoices (organization_id, client_id, invoice_no) values (%L, %L, %L)', public._id('orgA'), public._id('t_clientA'), 'X-1'));
select 'A direct update of journal_entries = ' || public._try('update public.journal_entries set memo = $$x$$');
select 'A truncate tickets = ' || public._try('truncate public.tickets');
select 'A reads webhook events table = ' || public._try('select 1 from public.marketing_webhook_events');
select 'A calls internal seed_org_defaults = ' || public._try(format('select public.seed_org_defaults(%L)', public._id('orgA')));
select 'A calls internal next_document_number = ' || public._try(format('select public.next_document_number(%L, %L, %L)', public._id('orgA'), 'INV', '2026'));

-- No JWT: the Data API runs as anonymous, which has no access.
reset role;
select set_config('request.jwt.claims', '', false);
set role anonymous;
-- anonymous cannot even use the public schema, so the probes run in a DO block.
do $$ begin perform 1 from public.clients; raise notice 'anonymous reads clients = allowed';
exception when others then raise notice 'anonymous reads clients = refused %', SQLSTATE; end $$;
do $$ begin perform public.create_organization('Anon', 'Anon'); raise notice 'anonymous calls create_organization = allowed';
exception when others then raise notice 'anonymous calls create_organization = refused %', SQLSTATE; end $$;
-- A token without a sub (e.g. a forged anonymous token) gets nothing as authenticated either.
reset role;
set role authenticated;
select 'authenticated without sub sees clients = ' || count(*) from public.clients;
select 'authenticated without sub create_organization = ' || public._try($$select public.create_organization('Nobody', 'Nobody')$$);
reset role;

-- Lead webhooks run as app_webhook: only the three webhook functions, no tables.
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.integrations (organization_id, provider, is_connected, connected_at) values (public._id('orgB'), 'whatsapp', true, now());
set role app_webhook;
select 'webhook resolves WhatsApp to Org B = ' || (public.webhook_resolve_org('whatsapp') = public._id('orgB'));
select 'webhook stores delivery = ' || public.webhook_record_delivery('whatsapp', 'd-1', 'message', '{"x":1}', public._id('orgB'));
select 'webhook repeated delivery = ' || public.webhook_record_delivery('whatsapp', 'd-1', 'message', '{"x":1}', public._id('orgB'));
select 'webhook upserts lead = ' || public._try(format('select public.webhook_upsert_lead(%L, %L, %L, %L, null, null, null, null, null, null, null, null)', public._id('orgB'), 'whatsapp', 'wa-1', 'Lead One'));
select 'webhook repeated lead = ' || public._try(format('select public.webhook_upsert_lead(%L, %L, %L, %L, null, null, null, null, null, null, null, null)', public._id('orgB'), 'whatsapp', 'wa-1', 'Lead One'));
select 'webhook reads clients = ' || public._try('select 1 from public.clients');
select 'webhook writes leads directly = ' || public._try(format('insert into public.marketing_leads (organization_id, full_name) values (%L, %L)', public._id('orgA'), 'x'));
select 'webhook creates organization = ' || public._try($$select public.create_organization('W', 'W')$$);
reset role;
select 'Org B WhatsApp leads stored = ' || count(*) from public.marketing_leads where organization_id = public._id('orgB') and external_id = 'wa-1';
select public._as('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select 'A sees Org B lead = ' || count(*) from public.marketing_leads where external_id = 'wa-1';
select 'A calls webhook function = ' || public._try($$select public.webhook_resolve_org('whatsapp')$$);
reset role;

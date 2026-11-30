-- Tenant-isolation and write-path security checks. Output is compared with
-- expected.txt by run.sh. Users A and B each own a separate organization.
\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@example.com','{"full_name":"A"}'),
 ('00000000-0000-0000-0000-00000000000b','b@example.com','{"full_name":"B"}') on conflict do nothing;
create table if not exists public._t(k text primary key, v text);
grant all on public._t to authenticated;

create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u, false);
  perform set_config('request.jwt.claim.role', 'authenticated', false);
end $$;

set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into public._t values ('orgA', public.create_organization('Org A','A'));
insert into public._t values ('clientA', public.create_client((select v::uuid from public._t where k='orgA'), 'Client One'));
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into public._t values ('orgB', public.create_organization('Org B','B'));

-- 1. tenant isolation: B cannot see A's client
select 'isolation: B sees A clients = ' || count(*) from public.clients where organization_id=(select v::uuid from public._t where k='orgA');
-- 2. permission probe: B asks about A
select 'probe: B learns A has client.create = ' || public.has_permission('00000000-0000-0000-0000-00000000000a',(select v::uuid from public._t where k='orgA'),'client.create');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
-- 3. own permission still works
select 'own: A has client.create = ' || public.has_permission('00000000-0000-0000-0000-00000000000a',(select v::uuid from public._t where k='orgA'),'client.create');
-- 4. direct update of financial field
with u as (update public.clients set opening_balance = 999999 where id=(select v::uuid from public._t where k='clientA') returning 1)
select 'direct update clients rows = ' || count(*) from u;
-- 5. forged audit log
insert into public.audit_logs(organization_id,user_id,action,entity_type) values ((select v::uuid from public._t where k='orgA'),'00000000-0000-0000-0000-00000000000b','forged','x');
select 'forged audit rows = ' || count(*) from public.audit_logs where action='forged';
-- 6. direct insert client bypassing RPC
insert into public.clients(organization_id,name,client_code) values ((select v::uuid from public._t where k='orgA'),'Direct','D-1');
select 'direct client rows = ' || count(*) from public.clients where name='Direct';
-- 7. RPC path still works
select 'rpc create_client ok = ' || (public.create_client((select v::uuid from public._t where k='orgA'), 'Client Two') is not null);
-- 8. ticket via RPC, then try to tamper with price directly
insert into public._t values ('ticketA', public.create_ticket_quick((select v::uuid from public._t where k='orgA'), (select v::uuid from public._t where k='clientA'), null, 'PNR1', 'Test Air', 'DAC', 'DXB', 'oneway', null, 100, 10, 0, 120));
select 'rpc create_ticket_quick ok = ' || ((select v from public._t where k='ticketA') is not null);
with u as (update public.tickets set selling_price = 1 where id=(select v::uuid from public._t where k='ticketA') returning 1)
select 'direct update tickets rows = ' || count(*) from u;
insert into public.ticket_transactions(organization_id,ticket_id,txn_type,to_status) values ((select v::uuid from public._t where k='orgA'),(select v::uuid from public._t where k='ticketA'),'refund','refunded');
select 'forged ticket txn rows = ' || count(*) from public.ticket_transactions where txn_type='refund';
-- 9. API key creation works with Supabase's extension layout (pgcrypto in "extensions")
select 'rpc create_api_key ok = ' || (public.create_api_key((select v::uuid from public._t where k='orgA'), 'probe', 'live') is not null);

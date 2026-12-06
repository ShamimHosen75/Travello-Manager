-- Shared fixture, included by each test file. Runs as the database owner.
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
\set QUIET on
create table if not exists public._t(k text primary key, v text);
grant all on public._t to authenticated, anonymous, app_webhook;
create or replace function public._id(_k text) returns uuid language sql stable as $$ select v::uuid from public._t where k = _k $$;
grant execute on function public._id(text) to authenticated, anonymous, app_webhook;

-- Act as a signed-in user: the claims a Neon Auth JWT carries.
create or replace function public._as(_sub text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', _sub, 'role', 'authenticated', 'email', _sub || '@example.com')::text, false);
end $$;
grant execute on function public._as(text) to authenticated, anonymous;

-- Run a statement and report whether it was refused, with the SQLSTATE class.
create or replace function public._try(_sql text) returns text language plpgsql as $$
begin
  execute _sql;
  return 'allowed';
exception when others then
  return 'refused ' || SQLSTATE;
end $$;
grant execute on function public._try(text) to authenticated, anonymous, app_webhook;
\set ON_ERROR_STOP off

-- Users: A owns Org A, B owns Org B. In Org A, R is a manager restricted to
-- branch North, S a manager restricted to branch South, and M a manager with no
-- branch (sees every branch).
\set ON_ERROR_STOP on
set role authenticated;
select public._as('00000000-0000-0000-0000-00000000000a');
insert into public._t values ('orgA', public.create_organization('Org A', 'Alice'));
select public._as('00000000-0000-0000-0000-00000000000b');
insert into public._t values ('orgB', public.create_organization('Org B', 'Bob'));
reset role;
select set_config('request.jwt.claims', '', false);

insert into public.branches (organization_id, name, code) values (public._id('orgA'), 'North', 'N'), (public._id('orgA'), 'South', 'S');
insert into public._t select 'north', id from public.branches where organization_id = public._id('orgA') and code = 'N';
insert into public._t select 'south', id from public.branches where organization_id = public._id('orgA') and code = 'S';
insert into public.profiles (id, full_name, email) values
  ('00000000-0000-0000-0000-00000000000c', 'Rana', 'r@example.com'),
  ('00000000-0000-0000-0000-00000000000d', 'Sumi', 's@example.com'),
  ('00000000-0000-0000-0000-00000000000e', 'Mitu', 'm@example.com');
insert into public.org_members (organization_id, user_id, role_id, branch_id)
select public._id('orgA'), u.id, r.id, u.branch
from (values ('00000000-0000-0000-0000-00000000000c'::uuid, public._id('north')),
             ('00000000-0000-0000-0000-00000000000d'::uuid, public._id('south')),
             ('00000000-0000-0000-0000-00000000000e'::uuid, null::uuid)) u(id, branch)
join public.roles r on r.organization_id = public._id('orgA') and r.slug = 'manager';

-- Tables (and views) with organization_id in which the caller can see rows of _org.
create or replace function public._org_leaks(_org uuid) returns text language plpgsql as $$
declare r record; n bigint; leaks text := '';
begin
  for r in select c.table_name from information_schema.columns c
           where c.table_schema = 'public' and c.column_name = 'organization_id' and c.table_name <> '_t'
           order by 1 loop
    begin
      execute format('select count(*) from public.%I where organization_id = %L', r.table_name, _org) into n;
      if n > 0 then leaks := leaks || r.table_name || ' '; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  return coalesce(nullif(trim(leaks), ''), 'none');
end $$;
grant execute on function public._org_leaks(uuid) to authenticated;

-- Let Org A managers post and cancel invoices so branch-restricted users can
-- exercise the accounting RPCs in the branch tests.
insert into public.role_permissions (role_id, permission_code)
select id, p from public.roles, unnest(array['accounting.post', 'invoice.cancel', 'ticket.cancel']) p
where organization_id = public._id('orgA') and slug = 'manager'
on conflict do nothing;

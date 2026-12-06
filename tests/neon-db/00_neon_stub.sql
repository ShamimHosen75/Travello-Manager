-- Minimal stand-ins for what a Neon branch with the Data API and Managed
-- Better Auth provides, so neon/migrations can be applied to plain
-- PostgreSQL 16 in CI. Not used on Neon itself.
--
-- * Roles: the Data API connects as "authenticator" and switches to
--   "authenticated" (JWT role claim) or "anonymous" (no role claim).
-- * pg_session_jwt: auth.session() returns the verified JWT claims,
--   auth.user_id() the sub claim as text and auth.uid() as uuid. Here the
--   claims come from the request.jwt.claims setting that the tests set.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then create role authenticator noinherit login; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'anonymous') then create role anonymous nologin; end if;
end $$;
do $$ begin if not pg_has_role($q$authenticator$q$, $q$authenticated$q$, $q$member$q$) then grant authenticated, anonymous to authenticator; end if; end $$;
create schema if not exists auth;
-- Like Neon: the auth schema is not usable by authenticated or anonymous (on
-- Neon it belongs to cloud_admin), but its functions are executable by PUBLIC.
-- SQL-standard bodies are stored parsed, so calling them needs no USAGE on the
-- schema, as with Neon's C functions. A SECURITY INVOKER PL/pgSQL function that
-- names auth.uid() in its own body still fails here, as it does on Neon.
create or replace function auth.session() returns jsonb language sql stable
  return coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
create or replace function auth.user_id() returns text language sql stable
  return nullif(auth.session() ->> 'sub', '');
create or replace function auth.uid() returns uuid language sql stable
  return case when auth.user_id() ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then auth.user_id()::uuid end;

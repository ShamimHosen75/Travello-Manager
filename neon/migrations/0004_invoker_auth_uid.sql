-- On Neon the auth schema (pg_session_jwt) belongs to cloud_admin, and
-- "authenticated" has no USAGE on it. Policies are fine, because Postgres
-- stores them already parsed. But SECURITY INVOKER PL/pgSQL functions parse
-- their SQL at run time, so a call to auth.uid() in them fails with
-- "permission denied for schema auth" (found on the dev branch: dashboard_kpis,
-- dashboard_charts and list_expenses). The branch owner cannot grant USAGE on
-- a schema it does not own.
--
-- Fix: public.current_uid() uses a SQL-standard body, which is also stored
-- already parsed, so it needs no schema lookup at run time and still runs as
-- the caller. The invoker functions call it instead of auth.uid().
CREATE OR REPLACE FUNCTION public.current_uid() RETURNS uuid
  LANGUAGE sql STABLE PARALLEL SAFE
  RETURN auth.uid();
REVOKE ALL ON FUNCTION public.current_uid() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_uid() TO authenticated;

DO $$
DECLARE
  f record;
  def text;
BEGIN
  FOR f IN
    SELECT p.oid FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND NOT p.prosecdef AND p.prolang = (SELECT oid FROM pg_language WHERE lanname = 'plpgsql')
      AND p.prosrc ~ 'auth\.uid\(\)'
  LOOP
    def := replace(pg_get_functiondef(f.oid), 'auth.uid()', 'public.current_uid()');
    EXECUTE def;
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND NOT p.prosecdef
      AND p.prolang <> (SELECT oid FROM pg_language WHERE lanname = 'internal')
      AND p.oid <> 'public.current_uid()'::regprocedure
      AND p.prosrc ~ 'auth\.'
  ) THEN
    RAISE EXCEPTION 'a SECURITY INVOKER function in public still calls the auth schema';
  END IF;
END $$;

-- create_api_key() calls gen_random_bytes() from pgcrypto but pins
-- search_path = public. On Supabase (including Lovable Cloud) pgcrypto lives in
-- the "extensions" schema, so every call failed with
--   function gen_random_bytes(integer) does not exist
-- and "Create API key" in Administration -> API & Webhooks never worked.
-- Verified on a fresh Supabase project on 2026-11-30.
ALTER FUNCTION public.create_api_key(uuid, text, text) SET search_path = public, extensions;

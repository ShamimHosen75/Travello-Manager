import { createClient } from "@neon/neon-js/supabase";
import type { Database } from "./types";
import { neonAuthUrl, neonDataApiUrl } from "./env";

// Browser client for Neon Managed Better Auth and the Neon Data API.
// `db.auth` has the Supabase-compatible auth API (signInWithPassword,
// signInWithOAuth, getSession, onAuthStateChange, ...); `db.from()` and
// `db.rpc()` go to the Data API with the signed-in user's JWT, so every query
// runs as the Postgres role `authenticated` under RLS, with auth.uid() set to
// the user's id. Nothing here grants extra access.
function createNeonClient() {
  return createClient<Database>({
    auth: { url: neonAuthUrl() },
    dataApi: { url: neonDataApiUrl() },
  });
}

let client: ReturnType<typeof createNeonClient> | undefined;

// Created on first use so that importing this module during SSR does not need
// the env vars until the client is actually used.
export const db = new Proxy({} as ReturnType<typeof createNeonClient>, {
  get(_, prop, receiver) {
    if (!client) client = createNeonClient();
    return Reflect.get(client, prop, receiver);
  },
});

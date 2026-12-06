import { neon } from "@neondatabase/serverless";

// Server-only Postgres connection for the lead webhooks. It logs in as a role
// that is a member of app_webhook (neon/migrations/0003), which can only
// execute the webhook_* functions: no table access, no RLS bypass.
// Import only from other *.server.ts modules or inside server handlers.
let sql: ReturnType<typeof neon> | undefined;

export function webhookSql() {
  if (!sql) {
    const url = process.env["NEON_WEBHOOK_DATABASE_URL"];
    if (!url) throw new Error("Missing server environment variable NEON_WEBHOOK_DATABASE_URL.");
    sql = neon(url);
  }
  return sql;
}

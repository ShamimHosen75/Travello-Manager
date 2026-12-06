import { createMiddleware } from "@tanstack/react-start";
import { db } from "./client";

// Registered as a global functionMiddleware in src/start.ts: the browser sends
// the current Neon Auth JWT with every server function call. The server never
// trusts it until requireNeonAuth has verified it.
export const attachNeonAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await db.auth.getSession();
  const token = data.session?.access_token;
  return next({
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
});

import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { neonAuthUrl } from "./env";
import { verifyNeonToken } from "./verify-token";

// Server function middleware: verifies the Neon Auth JWT that attachNeonAuth
// sent and exposes only the verified user id. Never read a user id from the
// request body or query.
export const requireNeonAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const request = getRequest();
  const user = await verifyNeonToken(request?.headers.get("authorization"), {
    authUrl: neonAuthUrl(),
  });
  return next({ context: { userId: user.userId, email: user.email, claims: user.claims } });
});

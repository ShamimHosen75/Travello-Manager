import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";

export type VerifiedUser = {
  userId: string;
  email: string | null;
  claims: JWTPayload;
};

export class UnauthorizedError extends Error {
  readonly statusCode = 401;
  constructor(reason: string) {
    super(`Unauthorized: ${reason}`);
    this.name = "UnauthorizedError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwksCache = new Map<string, JWTVerifyGetKey>();

/** Remote JWKS for a Neon Auth URL, cached per URL (jose also caches the keys). */
export function neonJwks(authUrl: string): JWTVerifyGetKey {
  let jwks = jwksCache.get(authUrl);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${authUrl}/.well-known/jwks.json`));
    jwksCache.set(authUrl, jwks);
  }
  return jwks;
}

/**
 * Verify a Neon Auth access token (EdDSA, 15 minute lifetime). Issuer and
 * audience are the origin of the auth URL. Only a verified `sub` is ever
 * returned as the user id.
 */
export async function verifyNeonToken(
  authorization: string | null | undefined,
  options: { authUrl: string; keys?: JWTVerifyGetKey },
): Promise<VerifiedUser> {
  if (!authorization) throw new UnauthorizedError("no authorization header");
  const token = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(
    authorization,
  )?.[1];
  if (!token) throw new UnauthorizedError("malformed bearer token");

  const origin = new URL(options.authUrl).origin;
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(token, options.keys ?? neonJwks(options.authUrl), {
      algorithms: ["EdDSA"],
      issuer: origin,
      audience: origin,
      requiredClaims: ["sub", "exp"],
    }));
  } catch {
    throw new UnauthorizedError("invalid token");
  }

  if (typeof payload.sub !== "string" || !UUID.test(payload.sub)) {
    throw new UnauthorizedError("invalid subject");
  }
  if (payload["role"] !== undefined && payload["role"] !== "authenticated") {
    throw new UnauthorizedError("unexpected role");
  }
  return {
    userId: payload.sub,
    email: typeof payload["email"] === "string" ? payload["email"] : null,
    claims: payload,
  };
}

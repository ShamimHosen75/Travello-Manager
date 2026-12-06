import { beforeAll, describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from "jose";
import { UnauthorizedError, verifyNeonToken } from "./verify-token";

const AUTH_URL = "https://ep-test-123.neonauth.ap-southeast-1.aws.neon.tech/neondb/auth";
const ORIGIN = new URL(AUTH_URL).origin;
const USER_ID = "dc42fa70-09a7-4038-a3bb-f61dda854910";

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>>;
let neonKey: KeyPair;
let attackerKey: KeyPair;
let keys: JWTVerifyGetKey;

beforeAll(async () => {
  neonKey = await generateKeyPair("EdDSA", { crv: "Ed25519" });
  attackerKey = await generateKeyPair("EdDSA", { crv: "Ed25519" });
  const jwk = { ...(await exportJWK(neonKey.publicKey)), kid: "neon-1", alg: "EdDSA" };
  keys = createLocalJWKSet({ keys: [jwk] });
});

function token(
  overrides: { sub?: string; iss?: string; aud?: string; exp?: number; role?: string } = {},
  signWith: KeyPair = neonKey,
) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ role: overrides.role ?? "authenticated", email: "owner@example.com" })
    .setProtectedHeader({ alg: "EdDSA", kid: "neon-1" })
    .setSubject(overrides.sub ?? USER_ID)
    .setIssuer(overrides.iss ?? ORIGIN)
    .setAudience(overrides.aud ?? ORIGIN)
    .setIssuedAt(now)
    .setExpirationTime(overrides.exp ?? now + 900)
    .sign(signWith.privateKey);
}

const verify = (authorization: string | null) =>
  verifyNeonToken(authorization, { authUrl: AUTH_URL, keys });

describe("verifyNeonToken", () => {
  it("accepts a valid Neon Auth token and returns only the verified sub", async () => {
    const user = await verify(`Bearer ${await token()}`);
    expect(user.userId).toBe(USER_ID);
    expect(user.email).toBe("owner@example.com");
  });

  it.each([
    ["no header", null],
    ["empty header", ""],
    ["not a bearer token", "Basic dXNlcjpwYXNz"],
    ["not a JWT", "Bearer abc"],
  ])("rejects %s", async (_label, header) => {
    await expect(verify(header)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("rejects an expired token", async () => {
    const past = Math.floor(Date.now() / 1000) - 60;
    await expect(verify(`Bearer ${await token({ exp: past })}`)).rejects.toThrow(/invalid token/);
  });

  it("rejects a token from another issuer", async () => {
    await expect(
      verify(`Bearer ${await token({ iss: "https://evil.example.com" })}`),
    ).rejects.toThrow(/invalid token/);
  });

  it("rejects a token for another audience", async () => {
    await expect(
      verify(`Bearer ${await token({ aud: "https://other.example.com" })}`),
    ).rejects.toThrow(/invalid token/);
  });

  it("rejects a token signed with a key that is not in Neon's JWKS", async () => {
    await expect(verify(`Bearer ${await token({}, attackerKey)}`)).rejects.toThrow(/invalid token/);
  });

  it("rejects an HS256 token (algorithm confusion)", async () => {
    const forged = await new SignJWT({ role: "authenticated" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(USER_ID)
      .setIssuer(ORIGIN)
      .setAudience(ORIGIN)
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode("guessable-secret"));
    await expect(verify(`Bearer ${forged}`)).rejects.toThrow(/invalid token/);
  });

  it("rejects a token whose payload was edited after signing", async () => {
    const [header, , signature] = (await token()).split(".");
    const payload = Buffer.from(
      JSON.stringify({
        sub: "00000000-0000-0000-0000-000000000001",
        iss: ORIGIN,
        aud: ORIGIN,
        exp: 9999999999,
      }),
    ).toString("base64url");
    await expect(verify(`Bearer ${header}.${payload}.${signature}`)).rejects.toThrow(
      /invalid token/,
    );
  });

  it("rejects a subject that is not a user id", async () => {
    await expect(verify(`Bearer ${await token({ sub: "admin" })}`)).rejects.toThrow(
      /invalid subject/,
    );
  });

  it("rejects a token for another database role", async () => {
    await expect(verify(`Bearer ${await token({ role: "neondb_owner" })}`)).rejects.toThrow(
      /unexpected role/,
    );
  });
});

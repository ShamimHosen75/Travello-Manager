// Neon endpoints. Both URLs are public (they reach the browser); access is
// controlled by Neon Auth sessions, Postgres grants and RLS, not by these URLs.
//   VITE_NEON_AUTH_URL      e.g. https://ep-xxx.neonauth.<region>.aws.neon.tech/neondb/auth
//   VITE_NEON_DATA_API_URL  e.g. https://ep-xxx.apirest.<region>.aws.neon.tech/neondb/rest/v1
// On the server the same values may also be given without the VITE_ prefix.

function read(name: "NEON_AUTH_URL" | "NEON_DATA_API_URL"): string | undefined {
  const fromVite = import.meta.env[`VITE_${name}`] as string | undefined;
  if (fromVite) return fromVite;
  return typeof process !== "undefined"
    ? process.env[name] || process.env[`VITE_${name}`]
    : undefined;
}

export function neonAuthUrl(): string {
  const url = read("NEON_AUTH_URL");
  if (!url) throw new Error("Missing environment variable VITE_NEON_AUTH_URL (Neon Auth URL).");
  return url.replace(/\/+$/, "");
}

export function neonDataApiUrl(): string {
  const url = read("NEON_DATA_API_URL");
  if (!url)
    throw new Error("Missing environment variable VITE_NEON_DATA_API_URL (Neon Data API URL).");
  return url.replace(/\/+$/, "");
}

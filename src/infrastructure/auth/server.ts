import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

export const authConfigured = Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET);
export const auth = authConfigured ? createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET!, sessionDataTtl: 60 },
  logLevel: "silent",
}) : null;

export async function getCurrentSession() {
  if (!auth) return { data: null, error: null };
  // SDK 0.8.2's local cache bypass compares with the string "true", although its
  // public query type says boolean. Force upstream checks on authorization paths
  // so a revoked session cannot survive for the session_data cookie's TTL.
  const input = { query: { disableCookieCache: "true" } } as unknown as Parameters<typeof auth.getSession>[0];
  return auth.getSession(input);
}

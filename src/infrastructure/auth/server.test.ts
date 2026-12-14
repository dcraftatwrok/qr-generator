import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const getSession = vi.hoisted(() => vi.fn().mockResolvedValue({ data: null, error: null }));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({ getSession }) }));
it("bypasses the installed SDK cache for authorization after password reset", async () => {
  vi.stubEnv("NEON_AUTH_BASE_URL", "https://auth.example.com"); vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
  try {
    const { getCurrentSession } = await import("./server");
    await getCurrentSession();
    expect(getSession).toHaveBeenCalledExactlyOnceWith({ query: { disableCookieCache: "true" } });
  } finally { vi.unstubAllEnvs(); }
});

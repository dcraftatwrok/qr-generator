import { beforeEach, afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({ prepareAccount: vi.fn(), sendCode: vi.fn(), checkCode: vi.fn(), setPassword: vi.fn(), allow: vi.fn() }));
vi.mock("@/infrastructure/auth/server", () => ({ authConfigured: true }));
vi.mock("@/infrastructure/auth/email-account", () => ({ emailAccountProvider: m }));
vi.mock("@/infrastructure/auth/request-limit", () => ({ createEmailRequestLimit: () => ({ allow: m.allow }) }));
import { POST } from "./route";
const input = { action: "request", mode: "register", email: "member@example.com" };
function request(body: unknown = input, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3100/api/account/email", { method: "POST", headers: { host: "127.0.0.1:3100", origin: "http://127.0.0.1:3100", "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
}
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("AUTH_EMAIL_FLOW_ENABLED", "true"); m.allow.mockResolvedValue(true); for (const fn of [m.prepareAccount, m.sendCode, m.checkCode, m.setPassword]) fn.mockResolvedValue({ error: null }); });
afterEach(() => vi.unstubAllEnvs());
it("blocks cross-origin, oversized and malformed requests before provider access", async () => {
  expect((await POST(request(input, { origin: "https://attacker.test" }))).status).toBe(403);
  expect((await POST(request(input, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
  expect((await POST(request(input, { "content-type": "text/plain" }))).status).toBe(415);
  expect((await POST(request({ ...input, junk: "x".repeat(4096) }))).status).toBe(413);
  expect((await POST(request({ action: "finish", email: input.email, otp: 123456, password: "new password" }))).status).toBe(400);
  expect(m.prepareAccount).not.toHaveBeenCalled(); expect(m.setPassword).not.toHaveBeenCalled();
});
it("never exposes pending credentials or provider errors and returns generic request success", async () => {
  const result = await POST(request()); expect(result.status).toBe(200); expect(await result.json()).toEqual({ error: null });
  expect(result.headers.get("cache-control")).toBe("no-store");
  m.sendCode.mockRejectedValue(new Error("private tokens in provider error"));
  const failure = await POST(request()); expect(failure.status).toBe(503); expect(await failure.text()).not.toContain("private");
});
it("fails closed when disabled and checks current OTP again on final submission", async () => {
  vi.stubEnv("AUTH_EMAIL_FLOW_ENABLED", "false"); expect((await POST(request())).status).toBe(503); expect(m.prepareAccount).not.toHaveBeenCalled();
  vi.stubEnv("AUTH_EMAIL_FLOW_ENABLED", "true"); m.setPassword.mockResolvedValue({ error: "otpExpired" });
  const result = await POST(request({ action: "finish", email: input.email, otp: "123456", password: "new password" }));
  expect(result.status).toBe(400); expect(await result.json()).toEqual({ error: "otpExpired" });
  expect(m.setPassword).toHaveBeenCalledExactlyOnceWith(input.email, "123456", "new password");
});

import { expect, it, vi } from "vitest";
import { createEmailAccount, type EmailAccountProvider } from "./email-account";
const provider = () => ({ prepareAccount: vi.fn().mockResolvedValue({ error: null }), sendCode: vi.fn().mockResolvedValue({ error: null }), checkCode: vi.fn().mockResolvedValue({ error: null }), setPassword: vi.fn().mockResolvedValue({ error: null }) });
it("prepares signup only and preserves an existing identity without changing its password", async () => {
  const p = provider(), limits = { allow: vi.fn().mockResolvedValue(true) }, flow = createEmailAccount(p, limits);
  p.prepareAccount.mockResolvedValue({ error: "accountExists" });
  expect(await flow.requestCode("register", " Owner@Example.com ")).toEqual({ error: null });
  expect(p.prepareAccount).toHaveBeenCalledExactlyOnceWith("owner@example.com");
  expect(p.sendCode).toHaveBeenCalledExactlyOnceWith("owner@example.com");
  expect(p.setPassword).not.toHaveBeenCalled();
  await flow.requestCode("recover", "owner@example.com"); expect(p.prepareAccount).toHaveBeenCalledOnce();
});
it("checks validation and server rate limits before any provider operation", async () => {
  const p = provider(), limits = { allow: vi.fn().mockResolvedValue(false) }, flow = createEmailAccount(p, limits);
  expect((await flow.requestCode("register", "invalid")).error).toBe("email"); expect(limits.allow).not.toHaveBeenCalled();
  expect((await flow.requestCode("register", "a@example.com")).error).toBe("rateLimited");
  expect(p.prepareAccount).not.toHaveBeenCalled(); expect(p.sendCode).not.toHaveBeenCalled();
  expect((await flow.setPassword("a@example.com", "12345", "password valid")).error).toBe("otpInvalid");
  expect((await flow.setPassword("a@example.com", "123456", "short")).error).toBe("passwordLength");
  expect(p.setPassword).not.toHaveBeenCalled();
});
it("always sends the original OTP to atomic reset; successful checking grants no standalone authority", async () => {
  const p = provider(), flow = createEmailAccount(p, { allow: async () => true });
  await flow.checkCode("owner@example.com", "123456");
  p.setPassword.mockResolvedValue({ error: "otpExpired" });
  expect(await flow.setPassword("owner@example.com", "123456", "new password")).toEqual({ error: "otpExpired" });
  expect(p.setPassword).toHaveBeenCalledExactlyOnceWith("owner@example.com", "123456", "new password");
});

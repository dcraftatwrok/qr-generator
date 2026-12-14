import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const methods = vi.hoisted(() => ({ signup: vi.fn(), send: vi.fn(), check: vi.fn(), reset: vi.fn() }));
vi.mock("./server", () => ({ auth: { signUp: { email: methods.signup }, emailOtp: { sendVerificationOtp: methods.send, checkVerificationOtp: methods.check, resetPassword: methods.reset } } }));
import { emailAccountProvider } from "./email-account";
beforeEach(() => { vi.resetAllMocks(); });
it("maps normalized SDK OTP errors to actionable safe messages", async () => {
  for (const [message, expected] of [["Invalid OTP", "otpInvalid"], ["OTP expired", "otpExpired"], ["Too many attempts", "rateLimited"], ["private provider details", "unavailable"]]) {
    methods.check.mockResolvedValue({ data: null, error: { code: "validation_failed", status: 400, message } });
    expect((await emailAccountProvider.checkCode("a@example.com", "123456")).error).toBe(expected);
    methods.reset.mockResolvedValue({ data: null, error: { code: "validation_failed", status: 400, message } });
    expect((await emailAccountProvider.setPassword("a@example.com", "123456", "new-password")).error).toBe(expected);
  }
});
it("keeps pending credentials server-only and uses the same OTP purpose for send/check/reset", async () => {
  methods.signup.mockResolvedValue({ error: null });
  methods.send.mockResolvedValue({ error: null });
  methods.check.mockResolvedValue({ data: { success: true }, error: null });
  methods.reset.mockResolvedValue({ data: { success: true }, error: null });
  expect(await emailAccountProvider.prepareAccount("a@example.com")).toEqual({ error: null });
  const first = methods.signup.mock.calls[0][0].password;
  await emailAccountProvider.prepareAccount("b@example.com");
  expect(first).toHaveLength(64); expect(first === methods.signup.mock.calls[1][0].password).toBe(false);
  await emailAccountProvider.sendCode("a@example.com"); await emailAccountProvider.checkCode("a@example.com", "123456"); await emailAccountProvider.setPassword("a@example.com", "123456", "new-password");
  expect(methods.send).toHaveBeenCalledWith({ email: "a@example.com", type: "forget-password" });
  expect(methods.check).toHaveBeenCalledWith({ email: "a@example.com", type: "forget-password", otp: "123456" });
  expect(methods.reset).toHaveBeenCalledWith({ email: "a@example.com", otp: "123456", password: "new-password" });
});

import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { sendMail, createTransport } = vi.hoisted(() => ({ sendMail: vi.fn(), createTransport: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport } }));
import { readEmailConfig } from "./config";
import { createSmtpTransport } from "./smtp";

const env = { EMAIL_PROVIDER: "gmail", EMAIL_SMTP_USER: "sender@gmail.com", EMAIL_SMTP_PASSWORD: "test-app-password" };
const message = { to: "recipient@example.com", subject: "ทดสอบ", text: "ข้อความ" };
function adapter(overrides: Record<string, string> = {}) {
  const config = readEmailConfig({ ...env, ...overrides });
  if (config.status !== "ready") throw new Error("Invalid test configuration");
  createTransport.mockReturnValue({ sendMail });
  return createSmtpTransport(config.smtp);
}
afterEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });

it("defaults to disabled and fails closed on invalid provider or missing credentials", () => {
  expect(readEmailConfig({})).toEqual({ status: "disabled" });
  for (const bad of [
    { EMAIL_PROVIDER: "typo" }, { ...env, EMAIL_SMTP_PASSWORD: "" },
    { ...env, EMAIL_FROM_NAME: "Name\nBcc: x" },
    { ...env, EMAIL_SMTP_USER: "a@gmail.com,b@gmail.com" },
    { ...env, EMAIL_PROVIDER: "smtp", EMAIL_SMTP_HOST: "https://mail.test", EMAIL_FROM_ADDRESS: "sender@example.com" },
    { ...env, EMAIL_PROVIDER: "smtp", EMAIL_SMTP_HOST: "smtp.test", EMAIL_SMTP_PORT: "25", EMAIL_FROM_ADDRESS: "sender@example.com" },
  ]) expect(readEmailConfig(bad)).toEqual({ status: "invalid" });
  expect(createTransport).not.toHaveBeenCalled();
});

it("Gmail pins sender and TLS host; no file/URL access or SMTP logs", async () => {
  sendMail.mockResolvedValue({ accepted: [message.to], rejected: [] });
  const transport = adapter({ EMAIL_SMTP_HOST: "evil.test", EMAIL_SMTP_PORT: "25", EMAIL_FROM_ADDRESS: "spoof@example.com" });
  expect(await transport.send(message)).toEqual({ status: "accepted" });
  expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({
    host: "smtp.gmail.com", port: 465, secure: true, requireTLS: true,
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    disableFileAccess: true, disableUrlAccess: true, logger: false, debug: false,
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
  }));
  expect(sendMail).toHaveBeenCalledExactlyOnceWith({
    from: { name: "QR Studio", address: env.EMAIL_SMTP_USER },
    to: { name: "", address: message.to }, envelope: { from: env.EMAIL_SMTP_USER, to: [message.to] },
    subject: message.subject, text: message.text, disableFileAccess: true, disableUrlAccess: true,
  });
});

it("supports switching to custom SMTP with mandatory STARTTLS", () => {
  adapter({ EMAIL_PROVIDER: "smtp", EMAIL_SMTP_HOST: "smtp.example.com", EMAIL_FROM_ADDRESS: "noreply@example.com" });
  expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ host: "smtp.example.com", port: 587, secure: false, requireTLS: true }));
});

it.each([
  ["EAUTH", "configuration"], ["EENVELOPE", "rejected"], ["EMESSAGE", "rejected"],
  ["EDNS", "unavailable"], ["ECONNECTION", "unavailable"],
  ["ETIMEDOUT", "deliveryUnknown"], ["ESOCKET", "deliveryUnknown"], ["unknown", "deliveryUnknown"],
])("maps %s safely without retry", async (code, reason) => {
  sendMail.mockRejectedValue(Object.assign(new Error("private provider response"), { code }));
  expect(await adapter().send(message)).toEqual({ status: "failed", reason });
  expect(sendMail).toHaveBeenCalledOnce();
});

it("does not report success for rejection or missing acceptance", async () => {
  const transport = adapter();
  sendMail.mockResolvedValue({ accepted: [], rejected: [message.to] });
  expect(await transport.send(message)).toEqual({ status: "failed", reason: "rejected" });
  sendMail.mockResolvedValue({ accepted: [], rejected: [] });
  expect(await transport.send(message)).toEqual({ status: "failed", reason: "deliveryUnknown" });
});

it("disabled service has no connection and no success simulation", async () => {
  vi.resetModules(); vi.stubEnv("EMAIL_PROVIDER", "disabled");
  const { getEmailService } = await import("./server");
  expect(await getEmailService().send(message)).toEqual({ status: "failed", reason: "notConfigured" });
  expect(getEmailService()).toBe(getEmailService());
  expect(createTransport).not.toHaveBeenCalled();
});

it("invalid config creates no transport; configured service is lazily reused", async () => {
  vi.resetModules(); vi.stubEnv("EMAIL_PROVIDER", "invalid");
  let module = await import("./server");
  expect(await module.getEmailService().send(message)).toEqual({ status: "failed", reason: "configuration" });
  expect(createTransport).not.toHaveBeenCalled();
  vi.resetModules();
  Object.entries(env).forEach(([key, value]) => vi.stubEnv(key, value));
  createTransport.mockReturnValue({ sendMail });
  module = await import("./server");
  expect(createTransport).not.toHaveBeenCalled();
  expect(module.getEmailService()).toBe(module.getEmailService());
  expect(createTransport).toHaveBeenCalledOnce();
  expect(sendMail).not.toHaveBeenCalled();
});

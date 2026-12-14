import "server-only";
import { isEmailAddress } from "@/domain/email";

export type SmtpConfig = {
  host: string; port: 465 | 587; user: string; password: string;
  from: { name: string; address: string };
};
export type EmailConfig = { status: "disabled" | "invalid" } | { status: "ready"; smtp: SmtpConfig };

/** Only deployment configuration may select a provider/host/sender. */
export function readEmailConfig(env: Readonly<Record<string, string | undefined>>): EmailConfig {
  const provider = env.EMAIL_PROVIDER ?? "disabled";
  if (provider === "disabled") return { status: "disabled" };
  if (provider !== "gmail" && provider !== "smtp") return { status: "invalid" };
  const user = env.EMAIL_SMTP_USER ?? "";
  const password = env.EMAIL_SMTP_PASSWORD ?? "";
  const name = env.EMAIL_FROM_NAME ?? "QR Studio";
  const address = provider === "gmail" ? user : env.EMAIL_FROM_ADDRESS ?? "";
  const host = provider === "gmail" ? "smtp.gmail.com" : env.EMAIL_SMTP_HOST ?? "";
  const port = provider === "gmail" ? "465" : env.EMAIL_SMTP_PORT ?? "587";
  if (!user.trim() || user.length > 320 || /[\r\n\0]/.test(user)
    || !password.trim() || password.length > 1024 || /[\r\n\0]/.test(password)
    || !name.trim() || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)
    || !isEmailAddress(address) || (port !== "465" && port !== "587")
    || host.length > 253 || !host.split(".").every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))) {
    return { status: "invalid" };
  }
  return { status: "ready", smtp: { host, port: Number(port) as 465 | 587, user, password, from: { name, address } } };
}

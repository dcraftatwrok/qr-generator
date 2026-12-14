import "server-only";
import { randomBytes } from "node:crypto";
import type { EmailAccountProvider } from "@/application/email-account";
import { auth } from "./server";
import { mapAuthError } from "./errors";

// @neon/auth 0.8.2 exposes these runtime endpoints but its server plugin type is
// unknown. Keep this narrow compatibility contract here, checked against its schema.
type OtpResult = { data?: { success?: boolean } | null; error: { code?: string; status?: number; message?: string } | null };
type ManagedEmailOtp = {
  sendVerificationOtp(input: { email: string; type: "forget-password" }): Promise<OtpResult>;
  checkVerificationOtp(input: { email: string; otp: string; type: "forget-password" }): Promise<OtpResult>;
  resetPassword(input: { email: string; otp: string; password: string }): Promise<OtpResult>;
};
const emailOtp = () => auth!.emailOtp as ManagedEmailOtp;
// Server SDK 0.8.2 normalizes plugin error codes to validation_failed. Only
// exact known messages are mapped; arbitrary provider text never reaches UI.
function otpError(error: OtpResult["error"]) {
  if (error?.message === "Invalid OTP") return "otpInvalid" as const;
  if (error?.message === "OTP expired") return "otpExpired" as const;
  if (error?.message === "Too many attempts") return "rateLimited" as const;
  return mapAuthError(error);
}

export const emailAccountProvider: EmailAccountProvider = {
  async prepareAccount(email) {
    if (!auth) return { error: "unavailable" };
    // Managed Auth requires a credential to create a pending email account.
    // This random value is never returned/stored locally and is replaced after OTP proof.
    // Branch policy MUST require verification and disable automatic signup mail.
    const result = await auth.signUp.email({ email, password: randomBytes(48).toString("base64url"), name: "QR Studio member" });
    return { error: mapAuthError(result.error) };
  },
  async sendCode(email) {
    if (!auth) return { error: "unavailable" };
    const result = await emailOtp().sendVerificationOtp({ email, type: "forget-password" });
    return { error: mapAuthError(result.error) };
  },
  async checkCode(email, otp) {
    if (!auth) return { error: "unavailable" };
    const result = await emailOtp().checkVerificationOtp({ email, otp, type: "forget-password" });
    return { error: result.error ? otpError(result.error) : result.data?.success ? null : "otpInvalid" };
  },
  async setPassword(email, otp, password) {
    if (!auth) return { error: "unavailable" };
    const result = await emailOtp().resetPassword({ email, otp, password });
    return { error: result.error ? otpError(result.error) : result.data?.success ? null : "unavailable" };
  },
};

import { validateEmail, validateNewPassword, validOtp, type AuthError } from "@/domain/auth";
export type EmailAccountMode = "register" | "recover";
export type EmailAccountResult = { error: AuthError | null };
export interface EmailAccountProvider {
  prepareAccount(email: string): Promise<EmailAccountResult>;
  sendCode(email: string): Promise<EmailAccountResult>;
  checkCode(email: string, otp: string): Promise<EmailAccountResult>;
  setPassword(email: string, otp: string, password: string): Promise<EmailAccountResult>;
}
export interface EmailRequestLimit { allow(email: string): Promise<boolean> }
export interface EmailAccountGateway {
  requestCode(mode: EmailAccountMode, email: string): Promise<EmailAccountResult>;
  checkCode(email: string, otp: string): Promise<EmailAccountResult>;
  setPassword(email: string, otp: string, password: string): Promise<EmailAccountResult>;
}

export function createEmailAccount(provider: EmailAccountProvider, limits: EmailRequestLimit): EmailAccountGateway {
  const normalized = (email: string) => email.trim().toLowerCase();
  const invalid = (email: string, otp?: string): AuthError | null => validateEmail(email) || (otp !== undefined && !validOtp(otp) ? "otpInvalid" : null);
  return {
    async requestCode(mode, email) {
      if (mode !== "register" && mode !== "recover") return { error: "unavailable" };
      const error = invalid(email); if (error) return { error };
      email = normalized(email);
      if (!await limits.allow(email)) return { error: "rateLimited" };
      if (mode === "register") {
        const created = await provider.prepareAccount(email);
        // Same email keeps its existing identity. Only mailbox proof can set a password.
        if (created.error && created.error !== "accountExists") return created;
      }
      return provider.sendCode(email);
    },
    async checkCode(email, otp) {
      const error = invalid(email, otp); if (error) return { error };
      return provider.checkCode(normalized(email), otp);
    },
    async setPassword(email, otp, password) {
      const error = invalid(email, otp) || validateNewPassword(password); if (error) return { error };
      // The provider verifies and consumes the OTP again atomically with reset/revocation.
      // A successful checkCode alone is never authorization to change credentials.
      return provider.setPassword(normalized(email), otp, password);
    },
  };
}

export type AuthMode = "login" | "register" | "recover";
export type AuthError = "email" | "passwordRequired" | "passwordLength" | "invalidCredentials" | "accountExists" | "rateLimited" | "verificationRequired" | "unavailable" | "accountNotLinked" | "oauthCancelled" | "sessionExpired" | "linkFailed" | "otpInvalid" | "otpExpired" | "passwordMismatch";
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export function validateEmail(email: unknown): AuthError | null {
  return typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "email" : null;
}
export function validateNewPassword(password: string): AuthError | null {
  if (!password) return "passwordRequired";
  return password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH ? "passwordLength" : null;
}
export const validOtp = (otp: unknown): otp is string => typeof otp === "string" && /^\d{6}$/.test(otp);

export function validateCredentials(mode: AuthMode, email: string, password: string): AuthError | null {
  if (validateEmail(email)) return "email";
  if (!password) return "passwordRequired";
  if (password.length > MAX_PASSWORD_LENGTH || (mode === "register" && password.length < MIN_PASSWORD_LENGTH)) return "passwordLength";
  return null;
}

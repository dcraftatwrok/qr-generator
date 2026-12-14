import type { AuthError } from "@/domain/auth";

export const authErrorCodes: readonly AuthError[] = ["email", "passwordRequired", "passwordLength", "invalidCredentials", "accountExists", "rateLimited", "verificationRequired", "unavailable", "accountNotLinked", "oauthCancelled", "sessionExpired", "linkFailed", "otpInvalid", "otpExpired", "passwordMismatch"];

// Provider codes stay in the adapter. Never render arbitrary callback text.
export function mapAuthError(error: { code?: string; status?: number } | null): AuthError | null {
  if (!error) return null;
  if (error.status === 429) return "rateLimited";
  switch (error.code?.toUpperCase()) {
    case "INVALID_OTP": case "OTP_NOT_FOUND": case "USER_NOT_FOUND": return "otpInvalid";
    case "OTP_EXPIRED": return "otpExpired";
    case "TOO_MANY_ATTEMPTS": case "TOO_MANY_REQUESTS": return "rateLimited";
    case "INVALID_CREDENTIALS": case "INVALID_EMAIL_OR_PASSWORD": case "INVALID_PASSWORD": return "invalidCredentials";
    case "EMAIL_EXISTS": case "USER_ALREADY_EXISTS": case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL": return "accountExists";
    case "EMAIL_NOT_CONFIRMED": case "EMAIL_NOT_VERIFIED": return "verificationRequired";
    case "WEAK_PASSWORD": case "PASSWORD_TOO_SHORT": case "PASSWORD_TOO_LONG": return "passwordLength";
    case "EMAIL_ADDRESS_INVALID": case "INVALID_EMAIL": return "email";
    case "ACCOUNT_NOT_LINKED": return "accountNotLinked";
    case "ACCESS_DENIED": return "oauthCancelled";
    case "UNAUTHORIZED": case "SESSION_EXPIRED": return "sessionExpired";
    case "EMAIL_DOES_NOT_MATCH": case "LINKING_DIFFERENT_EMAILS_NOT_ALLOWED":
    case "ACCOUNT_ALREADY_LINKED_TO_DIFFERENT_USER": case "UNABLE_TO_LINK_ACCOUNT":
    case "LINKING_NOT_ALLOWED": case "LINKING_FAILED": return "linkFailed";
    default: return "unavailable";
  }
}

export function oauthCallbackError(code: unknown): AuthError | null {
  if (code === undefined) return null;
  return typeof code === "string" ? mapAuthError({ code }) : "unavailable";
}

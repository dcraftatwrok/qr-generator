import { isEmailAddress } from "./email";
export type AuthEmailEvent = { id: string; email: string; code: string; purpose: "sign-in" | "email-verification" | "forget-password"; expiresAt: string };
export function parseAuthEmailEvent(input: unknown, now: number): AuthEmailEvent | null {
  if (!input || typeof input !== "object") return null;
  const e = input as { event_type?: unknown; event_id?: unknown; user?: { email?: unknown }; event_data?: { otp_code?: unknown; otp_type?: unknown; delivery_preference?: unknown; expires_at?: unknown } };
  const d = e.event_data;
  if (e.event_type !== "send.otp" || typeof e.event_id !== "string" || !/^[a-zA-Z0-9-]{8,100}$/.test(e.event_id)
    || !isEmailAddress(e.user?.email) || !d || typeof d.otp_code !== "string" || !/^\d{6}$/.test(d.otp_code)
    || !["sign-in", "email-verification", "forget-password"].includes(String(d.otp_type))
    || (d.delivery_preference !== undefined && d.delivery_preference !== "email")
    || typeof d.expires_at !== "string") return null;
  const expiry = Date.parse(d.expires_at);
  if (!Number.isFinite(expiry) || expiry <= now || expiry > now + 3_600_000) return null;
  return { id: e.event_id, email: e.user.email, code: d.otp_code, purpose: d.otp_type as AuthEmailEvent["purpose"], expiresAt: d.expires_at };
}

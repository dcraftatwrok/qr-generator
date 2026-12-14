import type { AuthEmailEvent } from "@/domain/auth-email";
import type { EmailService } from "./email-service";
import type { EmailRequestLimit } from "./email-account";
export interface EmailDeliveryLedger {
  claim(id: string, digest: string): Promise<"new" | "sent" | "pending" | "conflict">;
  sent(id: string, digest: string): Promise<void>;
}
export function createAuthEmailDelivery(email: EmailService, ledger: EmailDeliveryLedger, options: { emailFirstSignup?: boolean; limits?: EmailRequestLimit } = {}) {
  return async (event: AuthEmailEvent, digest: string): Promise<boolean> => {
    // Managed OTP signup also emits email-verification even with send-on-signup
    // disabled. This app verifies ownership atomically when setting the password
    // with forget-password OTP. Acknowledge the redundant code, without sending
    // a second email containing a code that cannot be used in the current form.
    if (options.emailFirstSignup && event.purpose === "email-verification") return true;
    const state = await ledger.claim(event.id, digest);
    if (state === "sent") return true;
    if (state !== "new") return false;
    // Also bound actual delivery: callers can reach the provider's public OTP
    // endpoints directly, bypassing the application's request endpoint limits.
    if (options.limits && !await options.limits.allow(event.email)) return false;
    const purpose = event.purpose === "forget-password" ? "ยืนยันอีเมลเพื่อตั้งรหัสผ่าน / Set your password"
      : event.purpose === "sign-in" ? "เข้าสู่ระบบ / Sign in" : "ยืนยันอีเมล / Verify email";
    const result = await email.send({
      to: event.email, subject: "QR Studio — รหัสยืนยัน / Verification code",
      text: `${purpose}\n\n${event.code}\n\nรหัสหมดอายุ / Expires (UTC): ${event.expiresAt}\nหากไม่ได้ร้องขอ ไม่ต้องดำเนินการและอย่าแชร์รหัสนี้\nIf you did not request this, ignore this email. Do not share this code.\n验证码如上，请勿分享。若非本人操作，请忽略此邮件。`,
    });
    // Keep failed/ambiguous claims: an SMTP timeout is not proof of non-delivery.
    // The user can request a fresh OTP/event; webhook retries must not double-send.
    if (result.status !== "accepted") return false;
    await ledger.sent(event.id, digest); return true;
  };
}

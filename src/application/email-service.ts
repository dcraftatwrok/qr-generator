import { isEmailMessage, type EmailMessage } from "@/domain/email";

/** Accepted means the provider accepted the message, not that it reached the inbox. */
export type EmailResult = { status: "accepted" } | {
  status: "failed";
  reason: "invalidMessage" | "notConfigured" | "configuration" | "rejected" | "unavailable" | "deliveryUnknown";
};
export interface EmailTransport {
  send(message: EmailMessage): Promise<EmailResult>;
}
export interface EmailService {
  send(message: EmailMessage): Promise<EmailResult>;
}

/** Internal use only: callers own authorization, recipient choice and rate limits. */
export function createEmailService(transport: EmailTransport): EmailService {
  return {
    async send(message) {
      if (!isEmailMessage(message)) return { status: "failed", reason: "invalidMessage" };
      // Copy the allowed fields. Never forward runtime extras (headers, files, URLs).
      const safeMessage = { to: message.to, subject: message.subject, text: message.text };
      try {
        return await transport.send(safeMessage);
      } catch {
        // Delivery may already have occurred. Do not retry or expose provider errors.
        return { status: "failed", reason: "deliveryUnknown" };
      }
    },
  };
}

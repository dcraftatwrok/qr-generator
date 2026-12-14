/** One plain-text transactional message. Sender and headers are server-owned. */
export type EmailMessage = Readonly<{ to: string; subject: string; text: string }>;

// Deliberately a single bare ASCII mailbox, not Nodemailer's address-list syntax.
// International content is supported; international mailboxes need a separate policy.
export function isEmailAddress(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 254) return false;
  const match = /^([A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+)@([A-Za-z0-9.-]+)$/.exec(value);
  if (!match || match[1].length > 64 || /^\.|\.$|\.\./.test(match[1])) return false;
  const labels = match[2].split(".");
  return labels.length >= 2 && labels.every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label));
}

export function isEmailMessage(value: unknown): value is EmailMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return isEmailAddress(message.to)
    && typeof message.subject === "string" && message.subject.trim().length > 0
    && message.subject.length <= 200 && !/[\u0000-\u001f\u007f]/.test(message.subject)
    && typeof message.text === "string" && message.text.trim().length > 0
    && message.text.length <= 50_000 && !message.text.includes("\0");
}

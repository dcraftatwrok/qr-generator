import { expect, it, vi } from "vitest";
import { createEmailService } from "./email-service";
import type { EmailMessage } from "@/domain/email";

const message = { to: "member+qr@example.com", subject: "แจ้งเตือน QR / 通知", text: "สวัสดีครับ\nHello 👋" };

it("sends international text once and strips untrusted mail options", async () => {
  const send = vi.fn().mockResolvedValue({ status: "accepted" });
  const service = createEmailService({ send });
  expect(await service.send({ ...message, bcc: "other@example.com", from: "spoof@example.com", attachments: [{ path: "/etc/passwd" }] } as EmailMessage)).toEqual({ status: "accepted" });
  expect(send).toHaveBeenCalledExactlyOnceWith(message);
});

it.each([
  null, {},
  { ...message, to: "a@example.com,b@example.com" },
  { ...message, to: "Alice <a@example.com>" },
  { ...message, to: "a@example.com\r\nBcc: other@example.com" },
  { ...message, to: "a..b@example.com" },
  { ...message, to: "a@-example.com" },
  { ...message, subject: "Hello\r\nBcc: other@example.com" },
  { ...message, subject: "x".repeat(201) },
  { ...message, text: " " },
  { ...message, text: "x".repeat(50_001) },
  { ...message, text: "secret\0" },
])("rejects malformed or unsafe input before calling a provider (%#)", async input => {
  const send = vi.fn();
  expect(await createEmailService({ send }).send(input as EmailMessage)).toEqual({ status: "failed", reason: "invalidMessage" });
  expect(send).not.toHaveBeenCalled();
});

it("never retries ambiguous delivery or exposes raw errors", async () => {
  const send = vi.fn().mockRejectedValue(new Error("password/token/recipient in provider error"));
  expect(await createEmailService({ send }).send(message)).toEqual({ status: "failed", reason: "deliveryUnknown" });
  expect(send).toHaveBeenCalledOnce();
});

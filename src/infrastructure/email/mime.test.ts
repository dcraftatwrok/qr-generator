import { expect, it, vi } from "vitest";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
vi.mock("server-only", () => ({}));
import { createEmailService } from "@/application/email-service";
import { createSmtpTransport } from "./smtp";

it("serializes a single-recipient MIME message with the real library, without network delivery", async () => {
  const stream = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  let mime = "";
  // Only replace SMTP delivery. Actual address handling, MIME and encoding still run.
  const spy = vi.spyOn(nodemailer, "createTransport").mockReturnValue({
    async sendMail(options: Parameters<typeof stream.sendMail>[0]) {
      const result = await stream.sendMail(options);
      mime = result.message.toString();
      expect(result.envelope).toEqual({ from: "sender@example.com", to: ["member@example.com"] });
      return { ...result, accepted: ["member@example.com"], rejected: [] };
    },
  } as unknown as Transporter<SMTPTransport.SentMessageInfo>);
  try {
    const service = createEmailService(createSmtpTransport({
      host: "smtp.example.com", port: 465, user: "sender@example.com", password: "test-secret",
      from: { address: "sender@example.com", name: "QR Studio" },
    }));
    const text = "สวัสดี 👋\nWelcome to QR Studio";
    expect(await service.send({ to: "member@example.com", subject: "QR Studio", text })).toEqual({ status: "accepted" });
    expect(mime).toContain("From: QR Studio <sender@example.com>");
    expect(mime).toContain("To: member@example.com");
    expect(mime).toContain("Content-Type: text/plain; charset=utf-8");
    const split = mime.search(/\r?\n\r?\n/);
    const body = mime.slice(split).trim();
    const decoded = mime.includes("Content-Transfer-Encoding: base64")
      ? Buffer.from(body, "base64").toString("utf8")
      : Buffer.from(body.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))), "latin1").toString("utf8");
    expect(decoded.replace(/\r\n/g, "\n").trim()).toBe(text);
    expect(mime).not.toContain("test-secret");
  } finally { spy.mockRestore(); stream.close(); }
});

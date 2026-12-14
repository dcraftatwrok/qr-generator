import "server-only";
import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import type { EmailTransport } from "@/application/email-service";
import type { SmtpConfig } from "./config";

export function createSmtpTransport(config: SmtpConfig): EmailTransport {
  const options: SMTPTransport.Options = {
    host: config.host, port: config.port, secure: config.port === 465,
    requireTLS: true, tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    disableFileAccess: true, disableUrlAccess: true,
    logger: false, debug: false,
  };
  const client = nodemailer.createTransport(options);
  return {
    async send(message) {
      try {
        const result = await client.sendMail({
          from: config.from, to: { address: message.to, name: "" },
          envelope: { from: config.from.address, to: [message.to] },
          subject: message.subject, text: message.text,
          disableFileAccess: true, disableUrlAccess: true,
        });
        if (result.rejected.length) return { status: "failed", reason: "rejected" };
        return result.accepted.length === 1
          ? { status: "accepted" }
          : { status: "failed", reason: "deliveryUnknown" };
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
        if (code === "EAUTH") return { status: "failed", reason: "configuration" };
        if (code === "EENVELOPE" || code === "EMESSAGE") return { status: "failed", reason: "rejected" };
        if (code === "EDNS" || code === "ECONNECTION") return { status: "failed", reason: "unavailable" };
        return { status: "failed", reason: "deliveryUnknown" };
      }
    },
  };
}

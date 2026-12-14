import "server-only";
import { createEmailService, type EmailService } from "@/application/email-service";
import { readEmailConfig } from "./config";
import { createSmtpTransport } from "./smtp";

let service: EmailService | undefined;

/** Shared Node-runtime composition root. Lazy: importing never sends or connects. */
export function getEmailService(): EmailService {
  if (service) return service;
  const config = readEmailConfig(process.env);
  if (config.status === "ready") {
    service = createEmailService(createSmtpTransport(config.smtp));
  } else {
    const reason = config.status === "disabled" ? "notConfigured" : "configuration";
    service = createEmailService({ send: async () => ({ status: "failed", reason }) });
  }
  return service;
}

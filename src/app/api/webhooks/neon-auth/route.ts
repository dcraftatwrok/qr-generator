import { createHash } from "node:crypto";
import { join } from "node:path";
import { parseAuthEmailEvent } from "@/domain/auth-email";
import { createAuthEmailDelivery } from "@/application/auth-email-delivery";
import { createEmailDeliveryLedger } from "@/infrastructure/email/delivery-ledger";
import { getEmailService } from "@/infrastructure/email/server";
import { createWebhookVerifier, WebhookVerificationError } from "@/infrastructure/auth/webhook";
import { readBodyBytes, RequestBodyError } from "@/infrastructure/http/body";
import { createEmailRequestLimit } from "@/infrastructure/auth/request-limit";
export const runtime = "nodejs";
let verifier: ReturnType<typeof createWebhookVerifier> | undefined;
const response = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  if (process.env.AUTH_EMAIL_WEBHOOK_ENABLED !== "true" || !process.env.NEON_AUTH_BASE_URL || !process.env.NEON_AUTH_COOKIE_SECRET) return response(503);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return response(415);
  try {
    const body = await readBodyBytes(request, 32_768);
    verifier ??= createWebhookVerifier(process.env.NEON_AUTH_BASE_URL);
    const verified = await verifier(body, request.headers);
    const event = parseAuthEmailEvent(verified, Date.now()); if (!event) return response(400);
    const deliver = createAuthEmailDelivery(getEmailService(), createEmailDeliveryLedger(join(process.cwd(), ".local-data", "email-delivery")), {
      emailFirstSignup: process.env.AUTH_EMAIL_FLOW_ENABLED === "true",
      limits: createEmailRequestLimit(join(process.cwd(), ".local-data", "email-delivery-rate"), process.env.NEON_AUTH_COOKIE_SECRET),
    });
    return response(await deliver(event, createHash("sha256").update(body).digest("hex")) ? 204 : 503);
  } catch (error) {
    return response(error instanceof WebhookVerificationError ? 401 : error instanceof RequestBodyError ? error.status : 503);
  }
}

import { join } from "node:path";
import { createEmailAccount } from "@/application/email-account";
import { emailAccountProvider } from "@/infrastructure/auth/email-account";
import { createEmailRequestLimit } from "@/infrastructure/auth/request-limit";
import { authConfigured } from "@/infrastructure/auth/server";
import { readBodyBytes, RequestBodyError } from "@/infrastructure/http/body";
export const runtime = "nodejs";
const json = (error: string | null, status = 200) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  // Enable only after the branch verification/revoke-session policy has been verified.
  if (!authConfigured || process.env.AUTH_EMAIL_FLOW_ENABLED !== "true") return json("unavailable", 503);
  const origin = `${new URL(request.url).protocol}//${request.headers.get("host")}`;
  if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") return json("unavailable", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return json("unavailable", 415);
  try {
    const data = JSON.parse(new TextDecoder().decode(await readBodyBytes(request, 4096)));
    if (!data || typeof data !== "object" || typeof data.email !== "string") return json("email", 400);
    const flow = createEmailAccount(emailAccountProvider, createEmailRequestLimit(join(process.cwd(), ".local-data", "email-rate"), process.env.NEON_AUTH_COOKIE_SECRET!));
    const result = data.action === "request" && (data.mode === "register" || data.mode === "recover")
      ? await flow.requestCode(data.mode, data.email)
      : data.action === "check" && typeof data.otp === "string"
        ? await flow.checkCode(data.email, data.otp)
        : data.action === "finish" && typeof data.otp === "string" && typeof data.password === "string"
          ? await flow.setPassword(data.email, data.otp, data.password) : { error: "unavailable" };
    return json(result.error, result.error === "rateLimited" ? 429 : result.error ? 400 : 200);
  } catch (error) { return json("unavailable", error instanceof RequestBodyError ? error.status : error instanceof SyntaxError ? 400 : 503); }
}

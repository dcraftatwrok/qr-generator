import { NextRequest } from "next/server";
import { auth } from "@/infrastructure/auth/server";
import { validateCredentials } from "@/domain/auth";
import { readBodyBytes, RequestBodyError } from "@/infrastructure/http/body";

const handlers = auth?.handler();
const unavailable = () => Response.json({ code: "AUTH_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (!handlers) return unavailable();
  if ((await context.params).path.join("/") === "get-session") {
    const url = new URL(request.url); url.searchParams.set("disableCookieCache", "true");
    return handlers.GET(new NextRequest(url, { headers: request.headers }), context);
  }
  return handlers.GET(request, context);
}
export const PUT = handlers?.PUT ?? unavailable;
export const PATCH = handlers?.PATCH ?? unavailable;
export const DELETE = handlers?.DELETE ?? unavailable;
export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (!handlers) return unavailable();
  const path = (await context.params).path.join("/");
  if (path === "sign-up/email" && process.env.AUTH_EMAIL_FLOW_ENABLED === "true") return Response.json({ code: "EMAIL_NOT_VERIFIED" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  if (path === "sign-up/email" || path === "sign-in/email") {
    // Bound credential input before parsing, and enforce the same rules server-side.
    if (!request.headers.get("content-type")?.includes("application/json")) return Response.json({ code: "INVALID_INPUT" }, { status: 415 });
    try {
      const body = new TextDecoder().decode(await readBodyBytes(request.clone(), 4096));
      const input = JSON.parse(body);
      if (typeof input.email !== "string" || typeof input.password !== "string") throw new Error("Invalid input");
      const error = validateCredentials(path === "sign-up/email" ? "register" : "login", input.email, input.password);
      if (error) return Response.json({ code: error === "email" ? "INVALID_EMAIL" : "PASSWORD_TOO_SHORT" }, { status: 400 });
    } catch (error) { return Response.json({ code: "INVALID_INPUT" }, { status: error instanceof RequestBodyError ? error.status : 400 }); }
  }
  return handlers.POST(request, context);
}

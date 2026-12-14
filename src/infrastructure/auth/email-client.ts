"use client";
import type { EmailAccountGateway, EmailAccountResult } from "@/application/email-account";
import { authErrorCodes } from "./errors";
async function post(body: Record<string, string>): Promise<EmailAccountResult> {
  try {
    const response = await fetch("/api/account/email", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (response.ok && data.error === null) return { error: null };
    return { error: authErrorCodes.includes(data.error) ? data.error : "unavailable" };
  } catch { return { error: "unavailable" }; }
}
export const emailAccountClient: EmailAccountGateway = {
  requestCode: (mode, email) => post({ action: "request", mode, email }),
  checkCode: (email, otp) => post({ action: "check", email, otp }),
  setPassword: (email, otp, password) => post({ action: "finish", email, otp, password }),
};

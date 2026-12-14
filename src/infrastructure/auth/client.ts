"use client";
import type { AuthGateway, AuthResult } from "@/application/auth-gateway";
import { mapAuthError } from "./errors";

// The server SDK owns cookies and OAuth verification. Use its same-origin HTTP
// endpoints without the browser SDK's persistent session broadcast/cache.
async function post(path: string, body: Record<string, string> = {}, redirect = false): Promise<AuthResult> {
  try {
    const response = await fetch(`/api/auth/${path}`, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) return { error: mapAuthError({ code: data.code, status: response.status }) };
    if (redirect) {
      if (typeof data.url !== "string") return { error: "unavailable" };
      const url = new URL(data.url);
      if (url.protocol !== "https:") return { error: "unavailable" };
      window.location.assign(url.href);
    }
    return { error: null };
  } catch { return { error: "unavailable" }; }
}

export const browserAuth: AuthGateway = {
  signIn: (email, password) => post("sign-in/email", { email, password }),
  // No public profile name is collected in this flow.
  signUp: (email, password) => post("sign-up/email", { email, password, name: "QR Studio member" }),
  signInWithGoogle: (callbackURL, errorCallbackURL) => post("sign-in/social", { provider: "google", callbackURL, ...(errorCallbackURL ? { errorCallbackURL } : {}) }, true),
  linkGoogle: callbackURL => post("link-social", { provider: "google", callbackURL, errorCallbackURL: callbackURL }, true),
  signOut: () => post("sign-out"),
};

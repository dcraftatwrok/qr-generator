"use client";
// Presentation hint only. Every private server operation must still authorize the session.
export async function checkMemberQRAccess(): Promise<boolean> {
  try {
    const response = await fetch("/api/qr/access", { credentials: "same-origin", cache: "no-store" });
    return response.ok && (await response.json()).allowed === true;
  } catch { return false; }
}

import "server-only";
import { createHmac } from "node:crypto";
import { mkdir, open, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import type { EmailRequestLimit } from "@/application/email-account";

/** Atomic filesystem slots for the current single-instance local deployment.
 * No addresses/OTP stored. Shared durable rate-limit storage is required for multi-instance. */
export function createEmailRequestLimit(root: string, secret: string, now = Date.now): EmailRequestLimit {
  async function claim(path: string): Promise<boolean> {
    try { const file = await open(path, "wx", 0o600); await file.close(); return true; }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "EEXIST") return false; throw error; }
  }
  return { async allow(email) {
    const time = now(), day = Math.floor(time / 86_400_000);
    const dir = join(root, String(day)); await mkdir(dir, { recursive: true, mode: 0o700 });
    for (const entry of await readdir(root)) if (/^\d+$/.test(entry) && Number(entry) < day - 1) await rm(join(root, entry), { recursive: true, force: true });
    const hash = createHmac("sha256", secret).update("email-request:" + email).digest("hex");
    if (!await claim(join(dir, `${hash}-${Math.floor(time / 60_000)}`))) return false;
    // Bound recipient hourly requests as well as total daily email requests.
    let recipientSlot = false;
    for (let i = 0; i < 5; i++) if (await claim(join(dir, `${hash}-hour-${Math.floor(time / 3_600_000)}-${i}`))) { recipientSlot = true; break; }
    if (!recipientSlot) return false;
    for (let i = 0; i < 100; i++) if (await claim(join(dir, `all-${i}`))) return true;
    return false;
  } };
}

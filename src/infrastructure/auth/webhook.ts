import "server-only";
import { createPublicKey, verify, type JsonWebKey } from "node:crypto";
type Key = JsonWebKey & { kid: string; alg?: string };
export class WebhookVerificationError extends Error {}
/** Cache only keys fetched from the configured Auth host, never a header-supplied URL. */
export function createWebhookVerifier(baseUrl: string, fetcher: typeof fetch = fetch, now = Date.now) {
  let keys: Key[] = [], refreshed = 0;
  let pending: Promise<void> | undefined;
  const url = new URL(baseUrl.replace(/\/$/, "") + "/.well-known/jwks.json");
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid Auth origin");
  async function keyFor(kid: string) {
    if ((!keys.some(key => key.kid === kid) || now() - refreshed > 300_000) && now() - refreshed > 10_000) {
      if (!pending) pending = (async () => {
        refreshed = now();
        const response = await fetcher(url, { redirect: "error", signal: AbortSignal.timeout(5000), cache: "no-store" });
        if (!response.ok) throw new Error("Keys unavailable");
        const data = await response.json();
        if (!Array.isArray(data.keys) || data.keys.length > 30) throw new Error("Invalid keys");
        keys = data.keys.filter((key: Key) => key.kty === "OKP" && key.crv === "Ed25519" && typeof key.kid === "string" && (!key.alg || key.alg === "EdDSA"));
      })().finally(() => { pending = undefined; });
      await pending;
    } else if (pending) await pending;
    return keys.find(key => key.kid === kid);
  }
  return async (body: Uint8Array, headers: Headers): Promise<unknown> => {
    const signature = headers.get("x-neon-signature"), kid = headers.get("x-neon-signature-kid"), timestamp = headers.get("x-neon-timestamp");
    if (!signature || signature.length > 2048 || !kid || kid.length > 200 || !timestamp || !/^\d{13}$/.test(timestamp) || Math.abs(now() - Number(timestamp)) > 300_000) throw new WebhookVerificationError();
    const parts = signature.split(".");
    if (parts.length !== 3 || parts[1] !== "" || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[2])) throw new WebhookVerificationError();
    let protectedHeader;
    try { protectedHeader = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")); } catch { throw new WebhookVerificationError(); }
    if (!protectedHeader || typeof protectedHeader !== "object" || protectedHeader.alg !== "EdDSA" || protectedHeader.kid !== kid || protectedHeader.crit || protectedHeader.jku || protectedHeader.jwk) throw new WebhookVerificationError();
    const key = await keyFor(kid); if (!key) throw new WebhookVerificationError();
    const payload = Buffer.from(`${timestamp}.${Buffer.from(body).toString("base64url")}`).toString("base64url");
    if (!verify(null, Buffer.from(`${parts[0]}.${payload}`), createPublicKey({ key, format: "jwk" }), Buffer.from(parts[2], "base64url"))) throw new WebhookVerificationError();
    let data;
    try { data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)); } catch { throw new WebhookVerificationError(); }
    if (!data || typeof data !== "object" || data.event_id !== headers.get("x-neon-event-id") || data.event_type !== headers.get("x-neon-event-type")) throw new WebhookVerificationError();
    return data;
  };
}

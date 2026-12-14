// Run behind the explicitly approved temporary tunnel. Exposes ONLY the webhook.
import http from "node:http";
import { pathToFileURL } from "node:url";
const path = "/api/webhooks/neon-auth";
/**
 * The optional observer is used only by opt-in integration tests, in memory,
 * after the app has verified the signature and the mail service accepted delivery.
 * @param {string} upstream
 * @param {(body: Buffer) => void} [onAccepted]
 */
export function createEmailWebhookRelay(upstream, onAccepted) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(upstream)) throw new Error("Relay requires loopback upstream");
  return http.createServer(async (req, res) => {
    if (req.method !== "POST" || req.url !== path) { res.writeHead(404); res.end(); return; }
    const chunks = []; let size = 0;
    try {
      for await (const part of req) { size += part.length; if (size > 32768) { res.writeHead(413); res.end(); return; } chunks.push(part); }
      const headers = { "content-type": "application/json" };
      for (const key of ["x-neon-signature", "x-neon-signature-kid", "x-neon-timestamp", "x-neon-event-type", "x-neon-event-id"]) if (typeof req.headers[key] === "string") headers[key] = req.headers[key];
      const body = Buffer.concat(chunks);
      const result = await fetch(upstream + path, { method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(25000) });
      if (result.status === 204) onAccepted?.(body);
      res.writeHead(result.status, { "Cache-Control": "no-store" }); res.end();
    } catch { if (!res.headersSent) res.writeHead(503); res.end(); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.EMAIL_RELAY_PORT || 3001);
  createEmailWebhookRelay(process.env.EMAIL_RELAY_UPSTREAM || "http://127.0.0.1:3000")
    .listen(port, "127.0.0.1", () => console.log(`Webhook-only relay listening on 127.0.0.1:${port}`));
}

import { generateKeyPairSync, sign } from "node:crypto";
import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createWebhookVerifier } from "./webhook";
import { parseAuthEmailEvent } from "@/domain/auth-email";
const now = 1_800_000_000_000;
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const key = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "EdDSA" };
const event = { event_id: "test-event-123456", event_type: "send.otp", user: { email: "member@example.com" }, event_data: { otp_code: "123456", otp_type: "forget-password", expires_at: new Date(now + 300_000).toISOString() } };
function signed(value: unknown = event, time = now) {
  const body = Buffer.from(JSON.stringify(value)), header = Buffer.from(JSON.stringify({ alg: "EdDSA", kid: key.kid })).toString("base64url");
  const payload = Buffer.from(`${time}.${body.toString("base64url")}`).toString("base64url");
  const signature = sign(null, Buffer.from(`${header}.${payload}`), privateKey).toString("base64url");
  return { body, headers: new Headers({ "x-neon-signature": `${header}..${signature}`, "x-neon-signature-kid": key.kid, "x-neon-timestamp": String(time), "x-neon-event-id": event.event_id, "x-neon-event-type": event.event_type }) };
}
it("verifies the documented double-encoded detached signature and reuses only trusted cached keys", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ keys: [key] }));
  const verify = createWebhookVerifier("https://auth.example.com/auth", fetcher, () => now), input = signed();
  expect(await verify(input.body, input.headers)).toEqual(event); await verify(input.body, input.headers);
  expect(fetcher).toHaveBeenCalledOnce();
  expect(String(fetcher.mock.calls[0][0])).toBe("https://auth.example.com/auth/.well-known/jwks.json");
  expect(parseAuthEmailEvent(event, now)?.code).toBe("123456");
});
it("rejects tampering, missing/stale/future signatures, mismatched IDs and untrusted kid", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ keys: [key] }));
  const verify = createWebhookVerifier("https://auth.example.com/auth", fetcher, () => now);
  for (const input of [signed(event, now - 300_001), signed(event, now + 300_001), { ...signed(), body: Buffer.from(JSON.stringify({ ...event, user: { email: "other@example.com" } })) }, { ...signed(), headers: new Headers() }]) await expect(verify(input.body, input.headers)).rejects.toThrow();
  const changed = signed(); changed.headers.set("x-neon-event-id", "other-event"); await expect(verify(changed.body, changed.headers)).rejects.toThrow();
  const badKid = signed(); badKid.headers.set("x-neon-signature-kid", "attacker"); await expect(verify(badKid.body, badKid.headers)).rejects.toThrow();
});
it("fails closed for invalid recipients, SMS, expired code or other event types", () => {
  for (const value of [{ ...event, user: { email: "a@example.com,b@example.com" } }, { ...event, event_type: "user.created" }, { ...event, event_data: { ...event.event_data, delivery_preference: "sms" } }, { ...event, event_data: { ...event.event_data, expires_at: new Date(now - 1).toISOString() } }]) expect(parseAuthEmailEvent(value, now)).toBeNull();
});

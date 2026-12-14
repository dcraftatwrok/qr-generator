import { mkdtemp, rm, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createEmailDeliveryLedger } from "./delivery-ledger";
import { createAuthEmailDelivery } from "@/application/auth-email-delivery";
import { createEmailRequestLimit } from "@/infrastructure/auth/request-limit";
const event = { id: "event-12345678", email: "owner@example.com", code: "123456", purpose: "forget-password" as const, expiresAt: "2026-12-01T00:00:00Z" };
it("sends once across concurrent duplicate calls and persists receipt without email/code", async () => {
  const root = await mkdtemp(join(tmpdir(), "qr-email-ledger-"));
  try {
    const send = vi.fn().mockResolvedValue({ status: "accepted" });
    const deliver = createAuthEmailDelivery({ send }, createEmailDeliveryLedger(root));
    await Promise.all([deliver(event, "digest"), deliver(event, "digest")]);
    expect(send).toHaveBeenCalledOnce();
    expect(await createAuthEmailDelivery({ send }, createEmailDeliveryLedger(root))(event, "digest")).toBe(true);
    expect(await deliver(event, "tampered")).toBe(false); expect(send).toHaveBeenCalledOnce();
    const disk = await readFile(join(root, (await readdir(root))[0]), "utf8");
    expect(disk).not.toContain(event.email); expect(disk).not.toContain(event.code);
  } finally { await rm(root, { recursive: true, force: true }); }
});
it("does not double-send after a timeout or process restart", async () => {
  const root = await mkdtemp(join(tmpdir(), "qr-email-timeout-"));
  try {
    const send = vi.fn().mockResolvedValue({ status: "failed", reason: "deliveryUnknown" });
    expect(await createAuthEmailDelivery({ send }, createEmailDeliveryLedger(root))(event, "digest")).toBe(false);
    expect(await createAuthEmailDelivery({ send }, createEmailDeliveryLedger(root))(event, "digest")).toBe(false);
    expect(send).toHaveBeenCalledOnce();
  } finally { await rm(root, { recursive: true, force: true }); }
});
it("bounds concurrent requests and retains recipient limits after restarting", async () => {
  const root = await mkdtemp(join(tmpdir(), "qr-email-rate-")); let now = 1_800_000_000_000;
  try {
    const limit = createEmailRequestLimit(root, "test-secret", () => now);
    const results = await Promise.all(Array.from({ length: 10 }, () => limit.allow(event.email)));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await createEmailRequestLimit(root, "test-secret", () => now).allow(event.email)).toBe(false);
    for (let i = 0; i < 4; i++) { now += 60_000; expect(await limit.allow(event.email)).toBe(true); }
    now += 60_000; expect(await limit.allow(event.email)).toBe(false);
  } finally { await rm(root, { recursive: true, force: true }); }
});

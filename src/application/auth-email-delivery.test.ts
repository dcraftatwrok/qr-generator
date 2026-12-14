import { expect, it, vi } from "vitest";
import { createAuthEmailDelivery } from "./auth-email-delivery";
it("email-first flow sends only usable codes; the shared delivery service still supports standalone verification", async () => {
  const send = vi.fn().mockResolvedValue({ status: "accepted" });
  const ledger = { claim: vi.fn().mockResolvedValue("new"), sent: vi.fn() };
  const event = { id: "test-event-123456", email: "owner@example.com", code: "123456", purpose: "email-verification" as const, expiresAt: "2026-12-01T00:00:00Z" };
  expect(await createAuthEmailDelivery({ send }, ledger, { emailFirstSignup: true })(event, "digest")).toBe(true);
  expect(send).not.toHaveBeenCalled(); expect(ledger.claim).not.toHaveBeenCalled();
  expect(await createAuthEmailDelivery({ send }, ledger)(event, "digest")).toBe(true);
  expect(send).toHaveBeenCalledOnce();
  await createAuthEmailDelivery({ send }, ledger, { emailFirstSignup: true })({ ...event, purpose: "forget-password" }, "digest-reset");
  expect(send).toHaveBeenCalledTimes(2);
});
it("applies delivery limits to new signed events, without charging accepted retries again", async () => {
  const send = vi.fn().mockResolvedValue({ status: "accepted" });
  const limits = { allow: vi.fn().mockResolvedValue(false) };
  const ledger = { claim: vi.fn().mockResolvedValue("new"), sent: vi.fn() };
  const event = { id: "test-event-123456", email: "owner@example.com", code: "123456", purpose: "forget-password" as const, expiresAt: "2026-12-01T00:00:00Z" };
  const deliver = createAuthEmailDelivery({ send }, ledger, { limits });
  expect(await deliver(event, "digest")).toBe(false); expect(send).not.toHaveBeenCalled();
  ledger.claim.mockResolvedValue("sent");
  expect(await deliver(event, "digest")).toBe(true); expect(limits.allow).toHaveBeenCalledOnce();
});

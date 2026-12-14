import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { createEmailWebhookRelay } from "../scripts/email-webhook-relay.mjs";
import { emailAccountMessages as messages } from "../src/i18n/email-account-messages";

test.use({ trace: "off", screenshot: "off", video: "off" });
process.env.PLAYWRIGHT_NO_COPY_PROMPT = "1";

test.describe("live managed email authentication", () => {
  test.skip(process.env.QR_AUTH_LIVE_TEST !== "1", "Explicit opt-in: isolated test branch and approved Gmail recipient required");
  let relay: ReturnType<typeof createEmailWebhookRelay>;
  let recipient = "";
  const codes: string[] = [];
  test.beforeAll(async () => {
    if (!process.env.QR_AUTH_BRANCH?.startsWith("test-auth-") || !process.env.QR_AUTH_TEST_BASE_URL || !process.env.QR_AUTH_TEST_RECIPIENT?.endsWith("@gmail.com")) throw new Error("Isolated test branch, test origin and controlled Gmail recipient are required");
    relay = createEmailWebhookRelay(process.env.QR_AUTH_TEST_BASE_URL, body => {
      const event = JSON.parse(body.toString());
      // Only this test's unique recipient; codes never leave memory or appear in reports.
      if (event.user?.email === recipient && event.event_data?.otp_type === "forget-password" && /^\d{6}$/.test(event.event_data?.otp_code)) codes.push(event.event_data.otp_code);
    });
    await new Promise<void>((resolve, reject) => { relay.once("error", reject); relay.listen(3001, "127.0.0.1", resolve); });
  });
  test.afterAll(async () => { codes.length = 0; if (relay) await new Promise<void>(resolve => relay.close(() => resolve())); });

  test("signup verifies email; reset consumes OTP, preserves identity/QR and revokes old sessions", async ({ page, browser, request }) => {
    test.setTimeout(180000);
    const base = process.env.QR_AUTH_TEST_BASE_URL!;
    const headers = { Origin: base };
    const mailbox = process.env.QR_AUTH_TEST_RECIPIENT!;
    recipient = mailbox.replace("@gmail.com", `+qr-e2e-${randomUUID()}@gmail.com`);
    const password = randomBytes(20).toString("hex"), replacement = randomBytes(20).toString("hex");
    const m = messages.en;
    async function nextCode() {
      await expect.poll(() => codes.length > 0, { timeout: 40000, message: "Signed webhook and SMTP acceptance" }).toBe(true);
      return codes.shift()!;
    }
    const post = (api: APIRequestContext, data: object) => api.post("/api/account/email", { headers, data });
    const oldSession = await browser.newContext({ baseURL: base });
    try {
      await page.goto("/register?lang=en");
      await page.locator("#email").fill(recipient);
      await page.getByRole("button", { name: m.send, exact: true }).click();
      await expect(page.locator("#otp")).toBeVisible({ timeout: 30000 });
      const code = await nextCode();
      const invalid = await post(request, { action: "check", email: recipient, otp: code === "000000" ? "000001" : "000000" });
      expect(invalid.status()).toBe(400);
      await page.locator("#otp").fill(code);
      await page.getByRole("button", { name: m.verify, exact: true }).click();
      await expect(page.locator("#password")).toBeVisible();
      await page.locator("#password").fill(password); await page.locator("#confirm-password").fill(password);
      await page.getByRole("button", { name: m.setPassword, exact: true }).click();
      await expect(page).toHaveURL(/\/account\?lang=en$/, { timeout: 30000 });
      const account = (await (await page.request.get("/api/auth/get-session")).json()).user;
      expect(Boolean(account.id && account.emailVerified)).toBe(true);
      await page.reload(); expect((await page.request.get("/api/qr/access")).status()).toBe(200);
      const config = { kind: "text", values: { value: "Preserve this QR after recovery" }, color: "#123456", shape: "square", size: 512, frame: "none", frameColor: "#123456", brand: "", caption: "" };
      const saved = await page.request.post("/api/library", { headers, data: { name: "Auth recovery proof", config } });
      expect(saved.status()).toBe(201); const qr = await saved.json();
      const reused = await post(request, { action: "finish", email: recipient, otp: code, password: replacement });
      expect(reused.status()).toBe(400);
      const secondLogin = await oldSession.request.post("/api/auth/sign-in/email", { headers, data: { email: recipient, password } });
      expect(secondLogin.status()).toBe(200);
      expect((await oldSession.request.get("/api/qr/access")).status()).toBe(200);
      // Respect the resend throttle; never change production limits to speed up tests.
      const resendReady = Date.now() + 61000;
      await expect.poll(() => Date.now() >= resendReady, { timeout: 65000, intervals: [1000] }).toBe(true);
      await page.goto("/forgot-password?lang=en");
      await page.locator("#email").fill(recipient); await page.getByRole("button", { name: m.send, exact: true }).click();
      await expect(page.locator("#otp")).toBeVisible({ timeout: 30000 });
      const resetCode = await nextCode();
      await page.locator("#otp").fill(resetCode); await page.getByRole("button", { name: m.verify, exact: true }).click();
      await page.locator("#password").fill(replacement); await page.locator("#confirm-password").fill(replacement);
      await page.getByRole("button", { name: m.setPassword, exact: true }).click();
      await expect(page).toHaveURL(/\/account\?lang=en$/, { timeout: 30000 });
      expect((await oldSession.request.get("/api/qr/access")).status()).toBe(401);
      expect(await (await oldSession.request.get("/api/auth/get-session")).json()).toBeNull();
      expect((await (await page.request.get("/api/auth/get-session")).json()).user.id === account.id).toBe(true);
      const kept = await page.request.get(`/api/library/${qr.id}`); expect(kept.status()).toBe(200); expect((await kept.json()).config).toEqual(config);
      const oldPassword = await request.post("/api/auth/sign-in/email", { headers, data: { email: recipient, password } }); expect(oldPassword.status()).toBe(401);
      expect((await post(request, { action: "finish", email: recipient, otp: resetCode, password })).status()).toBe(400);
      expect((await request.post("/api/auth/sign-up/email", { headers, data: { email: recipient, password } })).status()).toBe(403);
      expect((await post(request, { action: "finish", email: recipient, otp: "123456", password: "short" })).status()).toBe(400);
      expect((await request.post("/api/account/email", { headers: { Origin: "https://untrusted.example" }, data: { action: "request", mode: "register", email: recipient } })).status()).toBe(403);
      expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
      expect((await page.request.delete(`/api/library/${qr.id}`, { headers, data: { version: qr.version } })).status()).toBe(200);
      expect((await page.request.post("/api/auth/sign-out", { headers, data: {} })).status()).toBe(200);
      expect((await page.request.get("/api/qr/access")).status()).toBe(401);
      await page.goto("/login?lang=en"); await page.locator("#email").fill(recipient); await page.locator("#password").fill(replacement);
      await page.getByRole("button", { name: "Log in", exact: true }).click(); await expect(page).toHaveURL(/\/account\?lang=en$/, { timeout: 30000 });
    } finally { recipient = ""; codes.length = 0; await oldSession.close(); }
  });
  test("an existing unverified email keeps the same identity when registration is resumed", async ({ request }) => {
    test.setTimeout(60000);
    const base = process.env.QR_AUTH_TEST_BASE_URL!;
    const headers = { Origin: base };
    recipient = process.env.QR_AUTH_TEST_RECIPIENT!.replace("@gmail.com", `+qr-legacy-${randomUUID()}@gmail.com`);
    const original = randomBytes(20).toString("hex"), replacement = randomBytes(20).toString("hex");
    // Seed an old-style unverified account only on the isolated provider branch.
    const seeded = await request.post(process.env.NEON_AUTH_BASE_URL! + "/sign-up/email", { headers, data: { email: recipient, password: original, name: "Legacy auth fixture" } });
    expect(seeded.status()).toBe(200); const id = (await seeded.json()).user.id;
    const login = await request.post("/api/auth/sign-in/email", { headers, data: { email: recipient, password: original } });
    expect(login.status()).toBe(403);
    const requested = await request.post("/api/account/email", { headers, data: { action: "request", mode: "register", email: recipient } });
    expect(requested.status()).toBe(200);
    await expect.poll(() => codes.length > 0, { timeout: 30000 }).toBe(true); const otp = codes.shift()!;
    const finish = await request.post("/api/account/email", { headers, data: { action: "finish", email: recipient, otp, password: replacement } });
    expect(finish.status()).toBe(200);
    const signedIn = await request.post("/api/auth/sign-in/email", { headers, data: { email: recipient, password: replacement } });
    expect(signedIn.status()).toBe(200); const user = (await signedIn.json()).user;
    expect(user.id === id && user.emailVerified === true).toBe(true);
    recipient = ""; codes.length = 0;
  });

});

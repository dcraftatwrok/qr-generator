import { test, expect } from "@playwright/test";
import { emailAccountMessages } from "../src/i18n/email-account-messages";

test("auth pages link together, preserve locale and support password visibility", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?lang=th$/);
  await expect(page.getByRole("heading", { name: "เข้าสู่ระบบ", exact: true })).toBeVisible();
  await expect(page.locator("#password")).toHaveAttribute("autocomplete", "current-password");
  await page.locator("#email").fill("preview@example.com");
  await page.locator("#password").fill("Only a preview password");
  await page.getByRole("button", { name: "แสดงรหัสผ่าน" }).click();
  await expect(page.locator("#password")).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "ซ่อนรหัสผ่าน" }).click();
  await expect(page.locator("#password")).toHaveAttribute("type", "password");
  await page.locator("#language").selectOption("en");
  await expect(page.locator("#email")).toHaveValue("preview@example.com");
  await page.getByRole("link", { name: "Sign up", exact: true }).click();
  await expect(page).toHaveURL(/\/register\?lang=en$/);
  await expect(page.locator("#password")).toHaveCount(0);
  await expect(page.locator("#email")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Sign up with Google", exact: true })).toBeVisible();
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({ width: testInfo.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await page.goto("/register?lang=th");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath("register.png"), fullPage: true, scale: "css" });
  await page.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?lang=th$/);
  await expect(page.getByRole("heading", { name: "เข้าสู่ระบบ", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("login.png"), fullPage: true, scale: "css" });
});

test("unconfigured auth fails closed without submitting or storing credentials", async ({ page, request }) => {
  const status = await request.get("/api/auth/get-session");
  test.skip(status.status() !== 503, "Only applies before the provider is configured");
  const requests: string[] = [];
  page.on("request", request => { if (request.method() !== "GET") requests.push(request.url()); });
  await page.goto("/register");
  await expect(page.locator(".auth-setup-note")).toHaveCount(0);
  await page.locator("#email").fill("preview@example.com");
  await expect(page.locator("#password")).toHaveCount(0);
  await expect(page.getByRole("button", { name: emailAccountMessages.th.send, exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "ลงทะเบียนด้วย Google", exact: true })).toBeDisabled();
  await page.locator("#email").press("Enter");
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }))).toEqual({ local: 0, session: 0 });
  expect(page.url()).not.toContain("preview@example.com");
  const result = await request.post("/api/auth/sign-up/email", { data: { email: "preview@example.com", password: "Only a preview password" } });
  expect(result.status()).toBe(503);
  expect(result.headers()["cache-control"]).toBe("no-store");
  expect(await result.json()).toEqual({ code: "AUTH_UNAVAILABLE" });
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
});

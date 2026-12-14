import { test, expect } from "@playwright/test";
import { emailAccountMessages } from "../src/i18n/email-account-messages";
import { authMessages } from "../src/i18n/auth-messages";

test("real registration route uses email then code then password, preserves locale and draft destination", async ({ page }, info) => {
  const requests: Record<string, string>[] = []; let expired = true;
  await page.route("**/api/account/email", async route => {
    const body = route.request().postDataJSON(); requests.push(body);
    if (body.action === "check" && body.otp === "000000") return route.fulfill({ status: 400, json: { error: "otpInvalid" } });
    if (body.action === "finish" && expired) { expired = false; return route.fulfill({ status: 400, json: { error: "otpExpired" } }); }
    return route.fulfill({ json: { error: null } });
  });
  await page.route("**/api/auth/sign-in/email", route => route.fulfill({ status: 503, json: { code: "AUTH_UNAVAILABLE" } }));
  await page.goto("/register?lang=th&type=wifi");
  await expect(page.locator("#password")).toHaveCount(0);
  await page.locator("#email").fill("member@example.com");
  await page.getByRole("button", { name: emailAccountMessages.th.send, exact: true }).click();
  expect(requests[0]).toEqual({ action: "request", mode: "register", email: "member@example.com" });
  expect(requests[0]).not.toHaveProperty("password");
  await expect(page.locator("#otp")).toBeFocused();
  await page.locator("#otp").fill("000000");
  await page.getByRole("button", { name: emailAccountMessages.th.verify, exact: true }).click();
  await expect(page.locator("#auth-error")).toHaveText(authMessages.th.errors.otpInvalid);
  await page.locator("#otp").fill("123456");
  await page.getByRole("button", { name: emailAccountMessages.th.verify, exact: true }).click();
  await expect(page.locator("#password")).toBeFocused();
  for (const lang of ["th", "en", "zh-CN"] as const) {
    await page.locator("#language").selectOption(lang);
    await expect(page.getByLabel(emailAccountMessages[lang].confirm, { exact: true })).toBeVisible();
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) { await page.setViewportSize({ width, height: 1000 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  }
  await page.locator("#language").selectOption("th");
  await page.locator("#password").fill("new password 123"); await page.locator("#confirm-password").fill("different password");
  await page.getByRole("button", { name: emailAccountMessages.th.setPassword, exact: true }).click();
  await expect(page.locator("#auth-error")).toHaveText(authMessages.th.errors.passwordMismatch);
  expect(requests.filter(r => r.action === "finish")).toHaveLength(0);
  await page.locator("#confirm-password").fill("new password 123");
  await page.getByRole("button", { name: emailAccountMessages.th.setPassword, exact: true }).click();
  await expect(page.locator("#otp")).toBeVisible();
  await expect(page.locator("#auth-error")).toHaveText(authMessages.th.errors.otpExpired);
  await page.locator("#otp").fill("654321"); await page.getByRole("button", { name: emailAccountMessages.th.verify, exact: true }).click();
  await page.locator("#password").fill("new password 123"); await page.locator("#confirm-password").fill("new password 123");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await page.screenshot({ path: `docs/screenshots/email-password-${info.project.name}.png`, fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: emailAccountMessages.th.setPassword, exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(emailAccountMessages.th.success);
  await expect(page.locator("#password")).toHaveCount(0);
  await expect(page.locator("form a.auth-submit")).toHaveAttribute("href", "/login?lang=th&type=wifi");
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }))).toEqual({ local: 0, session: 0 });
  expect(page.url()).not.toContain("member@example.com");
});

test("recovery works via client navigation, retains entered code after errors and can change email", async ({ page }, info) => {
  let count = 0;
  await page.route("**/api/account/email", async route => {
    count++; const body = route.request().postDataJSON();
    return route.fulfill({ status: body.action === "check" ? 429 : 200, json: { error: body.action === "check" ? "rateLimited" : null } });
  });
  await page.goto("/login?lang=th&type=pdf"); await page.evaluate(() => Object.assign(window, { __clientNavigation: true }));
  await page.getByRole("link", { name: emailAccountMessages.th.recover, exact: true }).click();
  expect(await page.evaluate(() => "__clientNavigation" in window)).toBe(true);
  await expect(page).toHaveURL(/forgot-password\?lang=th&type=pdf$/);
  await page.locator("#email").fill("owner@example.com"); await page.getByRole("button", { name: emailAccountMessages.th.send, exact: true }).click();
  await expect(page.getByRole("button", { name: /ส่งอีกครั้งได้ใน/ })).toBeDisabled();
  await page.locator("#otp").fill("123456"); await page.locator("#otp").press("Enter");
  await expect(page.locator("#auth-error")).toHaveText(authMessages.th.errors.rateLimited); await expect(page.locator("#otp")).toHaveValue("123456");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await page.screenshot({ path: `docs/screenshots/email-recovery-${info.project.name}.png`, fullPage: true, animations: "disabled" });
  await page.getByRole("button", { name: emailAccountMessages.th.changeEmail, exact: true }).click();
  await expect(page.locator("#email")).toHaveValue("owner@example.com"); await expect(page.locator("#otp")).toHaveCount(0); expect(count).toBe(2);
  await page.goto("/forgot-password?lang=en"); await expect(page.getByRole("heading", { name: "Reset password" })).toBeVisible();
});

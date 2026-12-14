import { test, expect } from "@playwright/test";
import { memberContent, memberDesign } from "./helpers/studio";

async function memberUI(page: import("@playwright/test").Page) {
  // Layout-only fixture. Real authenticated navigation is covered in auth-live.
  await page.route("**/api/qr/access", route => route.fulfill({ json: { allowed: true } }));
  await page.goto("/");
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".member-shell")).toBeVisible();
  await memberContent(page);
}

test("signed-in layout collapses, keeps QR work, remembers preference and fits supported widths", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator(".member-sidebar")).toHaveCount(0);
  await memberUI(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator("#payload").fill("https://example.com/my-work");
  await memberDesign(page);
  await page.locator("#qr-color").fill("#71354a");
  const sidebar = page.locator(".member-sidebar");
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "สร้าง QR ใหม่", exact: true })).toHaveAttribute("aria-current", "page");
  const width = (await sidebar.boundingBox())!.width;
  await page.getByRole("button", { name: "ย่อเมนู", exact: true }).click();
  await expect(page.getByRole("button", { name: "ขยายเมนู", exact: true })).toHaveAttribute("aria-expanded", "false");
  await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeLessThan(width / 2);
  await expect(page.locator("#payload")).toHaveValue("https://example.com/my-work");
  await expect(page.locator("#qr-color")).toHaveValue("#71354a");
  await expect(page.getByTestId("studio-save")).toBeEnabled();
  await sidebar.getByRole("link", { name: "บัญชีของฉัน", exact: true }).focus();
  await expect(sidebar.locator('.member-nav-tooltip').filter({ hasText: "บัญชีของฉัน" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("sidebar-collapsed.png"), scale: "css" });
  await page.reload();
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("button", { name: "ขยายเมนู", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "ขยายเมนู", exact: true }).click();
  await expect(page.getByRole("button", { name: "ย่อเมนู", exact: true })).toHaveAttribute("aria-expanded", "true");
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, margin: getComputedStyle(document.querySelector(".shell-body")!).marginLeft }));
      expect(size.document, `${locale}/${width}: ${JSON.stringify(size)}`).toBeLessThanOrEqual(width);
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("sidebar-expanded.png"), scale: "css" });
});

test("mobile drawer traps focus, closes on Escape/backdrop and resize, and signs out", async ({ page }, info) => {
  await memberUI(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".member-sidebar")).toBeHidden();
  const opener = page.getByRole("button", { name: "เปิดเมนู", exact: true });
  await opener.click();
  const drawer = page.getByRole("dialog", { name: "เมนูหลัก", exact: true });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: "ปิดเมนู", exact: true })).toBeFocused();
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press("Tab");
    expect(await drawer.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.screenshot({ path: info.outputPath("sidebar-mobile.png"), scale: "css" });
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();
  await opener.click();
  await page.mouse.click(380, 400);
  await expect(drawer).toHaveCount(0);
  await opener.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(drawer).toHaveCount(0);
  await expect(page.locator(".member-sidebar")).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  await page.setViewportSize({ width: 390, height: 844 });
  await opener.click();
  await page.route("**/api/auth/sign-out", route => route.fulfill({ json: { success: true } }));
  await drawer.getByRole("button", { name: "ออกจากระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?lang=th$/);
  await expect(page.locator(".member-sidebar")).toHaveCount(0);
});

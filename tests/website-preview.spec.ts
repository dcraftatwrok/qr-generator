import { test, expect, type Page } from "@playwright/test";
import { memberKind } from "./helpers/studio";
import { studioFlowMessages } from "../src/i18n/studio-flow-messages";

async function openEditor(page: Page, clientNavigation = false) {
  await page.route("**/api/qr/access", r => r.fulfill({ json: { allowed: true } }));
  await page.route("**/api/library/folders", r => r.fulfill({ json: { folders: [], supportsHierarchy: false } }));
  await page.route("**/api/library/url-settings", r => r.fulfill({ json: { supportsCustomURL: false } }));
  if (clientNavigation) {
    await page.goto("/login");
    await page.evaluate(() => Object.assign(window, { __previewNavigation: true }));
    await page.locator("a.brand").click();
    await expect(page).toHaveURL(/\/(?:\?lang=th)?$/);
    expect(await page.evaluate(() => "__previewNavigation" in window)).toBe(true);
  } else await page.goto("/");
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await memberKind(page, "url");
}

test("website preview uses the effective destination before saving and only opens it on request", async ({ page, context }) => {
  const remote: string[] = [];
  context.on("request", request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== "127.0.0.1") remote.push(request.url());
  });
  await openEditor(page);
  const preview = page.getByTestId("mobile-content-preview");
  const open = preview.getByRole("link");
  await page.locator("#qr-name").fill("Internal campaign name");
  for (const invalid of ["", "javascript:alert(1)", "data:text/html,hello", "https://user:secret@example.com/"]) {
    await page.locator("#payload").fill(invalid);
    await expect(open).toHaveCount(0);
    await expect(preview.locator(".phone-empty")).toBeVisible();
  }
  await page.locator("#payload").fill("https://example.com/menu?source=qr#offers");
  await expect(preview.locator("h3")).toHaveText("example.com");
  await expect(preview).not.toContainText("Internal campaign name");
  await expect(open).toHaveAttribute("href", "https://example.com/menu?source=qr#offers");
  await page.locator(".qr-url-settings").getByRole("switch").check();
  await expect(open).toBeVisible(); // Dynamic has no redirect URL yet.
  await page.locator(".qr-inline-parameters summary").click();
  await page.getByRole("button", { name: "เพิ่มพารามิเตอร์", exact: true }).click();
  await page.getByLabel("ชื่อพารามิเตอร์", { exact: true }).fill("utm_campaign");
  await page.getByLabel("ค่า", { exact: true }).fill("summer sale");
  const destination = "https://example.com/menu?source=qr&utm_campaign=summer+sale#offers";
  await expect(open).toHaveAttribute("href", destination);
  await expect(preview.locator(".phone-link")).toHaveText(destination);
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", "noopener noreferrer");
  await page.locator(".qr-url-settings").getByRole("switch").uncheck();
  await expect(open).toHaveAttribute("href", destination);
  expect(remote).toEqual([]);
  // Fulfil locally: this test never visits an external website.
  await context.route("https://example.com/**", r => r.fulfill({ contentType: "text/html", body: "<title>Destination</title>" }));
  const popupPromise = page.waitForEvent("popup");
  await open.focus();
  await expect(open).toBeFocused();
  await page.keyboard.press("Enter");
  const popup = await popupPromise;
  await expect(popup).toHaveURL(destination);
  expect(await popup.evaluate(() => window.opener)).toBeNull();
  await popup.close();
  await expect(page.locator("#qr-name")).toHaveValue("Internal campaign name");
  await page.locator("#payload").fill("javascript:alert(1)");
  await expect(open).toHaveCount(0); // No stale valid destination.
});

test("website preview works after client navigation in three languages and narrow layouts", async ({ page }, info) => {
  await openEditor(page, true);
  const preview = page.getByTestId("mobile-content-preview");
  await page.locator("#payload").fill(`https://subdomain.example.com/${"long-path-".repeat(25)}?query=hello`);
  for (const locale of ["th", "en", "zh-CN"] as const) {
    await page.locator("#language").selectOption(locale);
    await expect(preview).toContainText(studioFlowMessages[locale].scanOpensWebsite);
    await expect(preview.getByRole("link", { name: studioFlowMessages[locale].openWebsiteNewTab })).toBeVisible();
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${width}`).toBe(true);
      expect(await preview.locator(".phone-content").evaluate(el => el.scrollWidth <= el.clientWidth), `phone ${locale}/${width}`).toBe(true);
    }
  }
  await page.locator("#language").selectOption("th");
  await page.locator("#qr-name").fill("Test website");
  await page.locator("#payload").fill("https://techsurf-th.web.app/");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await page.evaluate(() => { window.scrollTo(0, 0); return document.fonts.ready; });
  await preview.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `docs/screenshots/website-preview-${info.project.name}.png`, animations: "disabled", scale: "css" });
  await memberKind(page, "text");
  await page.locator("#payload").fill("ข้อความเดิมยังแสดงได้");
  await expect(preview.locator(".phone-message")).toHaveText("ข้อความเดิมยังแสดงได้");
  await expect(preview.getByRole("link")).toHaveCount(0);
});

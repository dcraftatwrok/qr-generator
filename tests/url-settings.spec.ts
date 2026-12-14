import { saveAndReopen } from "./helpers/studio";
import { test, expect, type Page } from "@playwright/test";
import { memberKind, memberDesign, memberContent } from "./helpers/studio";
import { qrPropertyMessages } from "../src/i18n/qr-property-messages";

async function setup(page: Page, supported = true) {
  await page.route("**/api/qr/access", r => r.fulfill({ json: { allowed: true } }));
  await page.route("**/api/library/folders", r => r.fulfill({ json: { folders: [], supportsHierarchy: false } }));
  await page.route("**/api/library/url-settings", r => r.fulfill({ json: { supportsCustomURL: supported } }));
  await page.goto("/");
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await memberKind(page, "url");
  await page.locator("#payload").fill("https://example.com/menu");
  const row = page.locator(".qr-url-settings");
  const basic = page.locator('.qr-settings-section').filter({has: page.locator('summary strong', {hasText: /^ข้อมูลพื้นฐาน$/})});
  await expect(basic.locator('.qr-url-settings')).toHaveCount(1);
  await expect(page.locator('.qr-settings-section').filter({has: page.locator('summary strong', {hasText: /^สถิติ$/})}).locator('.qr-url-settings')).toHaveCount(0);
  await expect(row.getByRole('switch')).toBeVisible();
  expect(await page.locator('#payload').evaluate((input) => !!(input.compareDocumentPosition(document.querySelector('.qr-url-settings')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await row.getByRole("switch", { name: "ใช้ QR เดิมเมื่อเปลี่ยนเว็บไซต์", exact: true }).check();
  return row;
}

test("automatic and custom URI validate, preserve drafts, save and lock the issued link", async ({ page }, info) => {
  const errors: string[] = []; page.on("pageerror", e => errors.push(e.message));
  const row = await setup(page);
  const custom = row.getByRole("button", { name: "ตั้งชื่อท้ายลิงก์เอง", exact: true });
  const automatic = row.getByRole("button", { name: "ให้ระบบตั้งชื่อให้", exact: true });
  await expect(page.locator("#qr-uri")).toHaveCount(0);
  await expect(row.getByRole("status")).toContainText("ระบบจะสร้างลิงก์ QR ให้เมื่อบันทึก");
  await expect(row.getByRole("alert")).toHaveCount(0);
  await expect(page.getByTestId("studio-next")).toBeEnabled();
  await custom.focus(); await page.keyboard.press("Enter");
  await expect(page.getByTestId("studio-next")).toBeDisabled();
  await expect(page.locator("#qr-uri")).toHaveAttribute("aria-invalid", "true");
  await page.locator("#qr-uri").fill("../bad");
  await expect(page.getByTestId("studio-next")).toBeDisabled();
  await automatic.click();
  await expect(page.getByTestId("studio-next")).toBeEnabled();
  await expect(row.getByRole("alert")).toHaveCount(0);
  await custom.click();
  await expect(page.locator("#qr-uri")).toHaveValue("../bad");
  await page.locator("#qr-uri").fill("shop-menu");
  for (const locale of ["th", "en", "zh-CN"] as const) {
    await page.locator("#language").selectOption(locale);
    await expect(row).toContainText(qrPropertyMessages[locale].urlSlugHelp);
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${width}`).toBe(true);
      await expect(page.locator("#qr-uri")).toHaveValue("shop-menu");
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await row.scrollIntoViewIfNeeded(); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `docs/screenshots/url-settings-${info.project.name}.png`, animations: "disabled", scale: "css" });
  let submitted: any; let taken = true;
  await page.route("**/api/library", async route => {
    submitted = route.request().postDataJSON();
    if (taken) return route.fulfill({ status: 409, json: { code: "urlTaken" } });
    return route.fulfill({ status: 201, json: { ...submitted, id: "url-test", version: 1, config: { ...submitted.config, redirect: "http://127.0.0.1:3000/r/shop-menu" } } });
  });
  await memberDesign(page); await page.getByTestId("studio-save").click();
  await expect(page.locator(".member-save-action")).toContainText("ชื่อท้ายลิงก์นี้ถูกใช้แล้ว");
  await memberContent(page); await expect(page.locator("#qr-uri")).toHaveValue("shop-menu");
  taken = false;
  await memberDesign(page); await saveAndReopen(page);
  expect(submitted.config.properties.url).toEqual({ automatic: false, slug: "shop-menu" });
  expect(submitted.config.values.value).toBe("https://example.com/menu");
  await memberContent(page);
  await expect(custom).toHaveCount(0);
  await expect(row.getByRole("switch")).toHaveCount(0);
  await expect(page.locator("#qr-uri")).toHaveValue("http://127.0.0.1:3000/r/shop-menu");
  await expect(page.locator("#qr-uri")).toHaveAttribute("readonly", "");
  expect(errors).toEqual([]);
});

test("legacy schema keeps automatic URI usable and removes duplicate parameter controls", async ({ page }, info) => {
  const row = await setup(page, false);
  await expect(row.getByRole("switch")).toHaveCount(1);
  await expect(row.getByRole("switch")).toBeEnabled();
  await expect(row.getByRole("button", { name: "ตั้งชื่อท้ายลิงก์เอง" })).toHaveCount(0);
  await expect(page.locator("#qr-uri")).toHaveCount(0);
  await expect(row.getByRole("status")).toContainText("ระบบจะสร้างลิงก์ QR ให้เมื่อบันทึก");
  await expect(row).not.toContainText("ยังไม่พร้อม");
  await expect(row).not.toContainText("URI");
  await expect(row).not.toContainText("Dynamic QR");
  for (const locale of ["th", "en", "zh-CN"] as const) {
    await page.locator("#language").selectOption(locale);
    await expect(row.getByRole("status")).toContainText(qrPropertyMessages[locale].urlPendingHelp);
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({width, height:900});
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({width:info.project.name === "mobile" ? 390 : 1440,height:900});
  await row.scrollIntoViewIfNeeded(); await page.evaluate(() => document.fonts.ready);
  await page.locator(".qr-settings-section").filter({has:row}).screenshot({path:`docs/screenshots/url-settings-simple-${info.project.name}.png`,animations:"disabled",scale:"css"});
  await expect(page.getByTestId("studio-next")).toBeEnabled();
  await expect(row.getByRole("alert")).toHaveCount(0);
  await expect(row.getByRole("button", { name: "เพิ่มพารามิเตอร์" })).toHaveCount(0);
  await page.locator(".qr-inline-parameters summary").click();
  await expect(page.getByRole("button", { name: "เพิ่มพารามิเตอร์" })).toHaveCount(1);
  const mobile = info.project.name === "mobile";
  if (mobile) await page.getByRole("button", { name: "เปิดเมนู", exact: true }).click();
  const menu = mobile ? page.getByRole("dialog", { name: "เมนูหลัก", exact: true }) : page.locator(".member-sidebar");
  await menu.getByRole("link", { name: "สร้าง QR ใหม่", exact: true }).click();
  await expect(page).toHaveURL(/\/\?lang=th$/);
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await memberKind(page, "url");
  await row.getByRole("switch", { name: "ใช้ QR เดิมเมื่อเปลี่ยนเว็บไซต์", exact: true }).check();
  await expect(row.getByRole("switch")).toBeChecked();
  await expect(page.locator("#qr-uri")).toHaveCount(0);
  await expect(row.getByRole("status")).toContainText("ระบบจะสร้างลิงก์ QR ให้เมื่อบันทึก");
  await expect(row.getByRole("alert")).toHaveCount(0);
  let submitted: any;
  const issuedLink = "http://127.0.0.1:3000/r/11111111-1111-1111-1111-111111111111";
  await page.route("**/api/library", async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({status:201,json:{...submitted,id:"auto-link",version:1,config:{...submitted.config,redirect:issuedLink}}});
  });
  await page.locator("#payload").fill("https://example.com/automatic");
  await memberDesign(page);
  await expect(page.locator(".download-primary")).toHaveCount(0);
  await saveAndReopen(page);
  expect(submitted.config.mode).toBe("dynamic");
  expect(submitted.config.properties.url).toEqual({automatic:true,slug:""});
  await memberContent(page);
  await expect(page.getByLabel("ลิงก์ QR ของคุณ", {exact:true})).toHaveValue(issuedLink);
  await expect(row.getByRole("status")).toHaveCount(0);
  await expect(row.getByRole("switch")).toHaveCount(0);
});

import { saveAndReopen } from "./helpers/studio";
import { test, expect } from "@playwright/test";
import { memberContent, memberKind, memberDesign } from "./helpers/studio";

async function member(page: import("@playwright/test").Page) {
  await page.route("**/api/qr/access", r => r.fulfill({ json: { allowed: true } }));
  await page.goto("/");
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".member-flow")).toHaveAttribute("data-step", "1");
}

test("member steps preserve content and design, preview safely, and save the current config", async ({ page }, info) => {
  const remote: string[] = [];
  page.on("request", r => { if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "127.0.0.1") remote.push(r.url()); });
  await member(page);
  await expect(page.locator("#qr-types button")).toHaveCount(23);
  await expect(page.locator(".member-flow-navigation")).toHaveCount(0);
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    await expect(page.locator('#qr-types [aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator("#qr-types .type-check")).toHaveCount(0);
    await expect(page.locator(".member-preview-heading span")).toHaveCount(0);
    await expect(page.getByTestId("studio-step-2")).toBeDisabled();
  }
  await page.locator("#language").selectOption("th");
  await expect(page.getByTestId("studio-step-3")).toBeDisabled();
  await memberKind(page, "text");
  await page.locator("#qr-name").fill("ข้อความของร้าน");
  await expect(page.getByTestId("studio-next")).toBeDisabled();
  await page.locator("#payload").fill("สวัสดี 你好 <script>window.__unsafe=true</script>");
  await expect(page.locator(".phone-message")).toContainText("<script>");
  expect(await page.evaluate(() => "__unsafe" in window)).toBe(false);
  await expect(page.locator(".member-flow-navigation button")).toHaveText(["ประเภท QR", "ย้อนกลับ", "ถัดไป"]);
  await expect(page.locator(".member-type-summary button")).toHaveCount(0);
  await page.getByTestId("studio-choose-type").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".member-flow")).toHaveAttribute("data-step", "1");
  await expect(page.locator(".member-flow-intro h1")).toBeFocused();
  await expect(page.locator('#qr-types [data-kind="text"]')).toHaveAttribute("aria-pressed", "true");
  await memberDesign(page);
  await page.locator("#qr-color").fill("#71354a");
  await expect(page.getByTestId("studio-save")).toBeEnabled();
  await memberContent(page);
  await expect(page.locator("#payload")).toHaveValue(/สวัสดี/);
  await page.locator("#language").selectOption("en");
  await expect(page.locator(".phone-message")).toContainText("สวัสดี");
  await memberDesign(page);
  await expect(page.locator("#qr-color")).toHaveValue("#71354a");
  await page.getByTestId("studio-choose-type").click();
  await expect(page.locator(".member-flow")).toHaveAttribute("data-step", "1");
  await memberDesign(page);
  await expect(page.locator("#qr-color")).toHaveValue("#71354a");
  let saved: Record<string, any> | undefined;
  await page.route("**/api/library", async route => {
    saved = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { ...saved, id: "test-record", version: 1 } });
  });
  await saveAndReopen(page);
  expect(saved?.name).toBe("ข้อความของร้าน");
  expect(saved?.config.color).toBe("#71354a");
  expect(saved?.config.values.value).toContain("สวัสดี");
  await page.locator("#language").selectOption("th");
  await memberContent(page);
  await page.evaluate(() => { window.scrollTo(0, 0); return document.fonts.ready; });
  await page.screenshot({ path: `docs/screenshots/member-flow-content-${info.project.name}.png`, animations: "disabled" });
  expect(remote).toEqual([]);
});

test("member preview masks Wi-Fi secrets, blocks invalid links and fits all steps and languages", async ({ page }) => {
  await member(page);
  await memberKind(page, "wifi");
  await page.locator("#content-ssid").fill("Cafe Network");
  await page.locator("#content-password").fill("private-pass-123");
  await expect(page.getByTestId("mobile-content-preview")).toContainText("Cafe Network");
  await expect(page.getByTestId("mobile-content-preview")).not.toContainText("private-pass-123");
  await memberKind(page, "url");
  await page.locator("#payload").fill("javascript:alert(1)");
  await expect(page.getByTestId("studio-step-3")).toBeDisabled();
  await expect(page.locator(".phone-link")).toHaveCount(0);
  await page.locator("#payload").fill("https://example.com/menu");
  await expect(page.locator(".phone-link")).toHaveText("https://example.com/menu");
  for (const lang of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(lang);
    for (const step of [1, 2, 3]) {
      await page.getByTestId(`studio-step-${step}`).click();
      for (const width of [320, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang}/${step}/${width}`).toBe(true);
      }
    }
  }
});

test("create new menu starts a fresh QR at type selection on desktop and mobile", async ({ page }, info) => {
  await member(page);
  await memberKind(page, "text");
  await page.locator("#qr-name").fill("Old draft");
  await page.locator("#payload").fill("Old content");
  await memberDesign(page);
  await page.locator("#qr-color").fill("#71354a");
  await memberContent(page);
  for (const step of [2, 3]) {
    await page.getByTestId(`studio-step-${step}`).click();
    const mobile = info.project.name === "mobile";
    if (mobile) await page.getByRole("button", { name: "เปิดเมนู", exact: true }).click();
    const menu = mobile ? page.getByRole("dialog", { name: "เมนูหลัก", exact: true }) : page.locator(".member-sidebar");
    await menu.getByRole("link", { name: "สร้าง QR ใหม่", exact: true }).click();
    await expect(page).toHaveURL(/\/\?lang=th$/);
    // This route uses the real application; only session access is stubbed.
    await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(page.locator(".member-flow")).toHaveAttribute("data-step", "1");
    await expect(page.locator("#qr-types button")).toHaveCount(23);
    await expect(page.locator('#qr-types [aria-pressed="true"]')).toHaveCount(0);
    await expect(page.getByTestId("studio-step-2")).toBeDisabled();
    await expect(page.locator(".member-flow-navigation")).toHaveCount(0);
    await expect(page.locator("#qr-name")).toHaveValue("");
    await expect(page.locator("#qr-color")).not.toHaveValue("#71354a");
    await expect(page.locator("#language")).toHaveValue("th");
    if (step === 2) {
      await memberKind(page, "text");
      await expect(page.locator("#payload")).toHaveValue("");
      await page.locator("#payload").fill("Second draft");
    }
  }
  await page.screenshot({ path: `docs/screenshots/create-new-${info.project.name}.png`, animations: "disabled" });
});

test("publication date is optional, shares validity settings, and saves a dynamic QR", async ({ page }, info) => {
  await member(page);
  await memberKind(page, "url");
  await page.locator("#payload").fill("https://example.com/announcement");
  const schedule = page.locator(".qr-settings-section").first();
  const publication = schedule.getByRole("switch", { name: "กำหนดวันที่ประกาศ", exact: true });
  const date = schedule.getByLabel("วันที่ที่จะประกาศ", { exact: true });
  const end = schedule.getByLabel("วันสิ้นสุด (ไม่บังคับ)", { exact: true });
  await expect(publication).not.toBeChecked();
  await expect(date).toHaveCount(0);
  await expect(page.getByTestId("studio-next")).toBeEnabled();
  await publication.check();
  await expect(page.getByTestId("studio-next")).toBeDisabled();
  await expect(schedule.getByRole("switch", { name: "เปิดใช้งานช่วงเวลา", exact: true })).not.toBeChecked();
  await expect(schedule.getByRole("combobox")).toHaveValue("Asia/Bangkok");
  await date.fill("2099-11-25T09:00");
  await expect(end).toHaveValue("");
  await expect(page.getByTestId("studio-next")).toBeEnabled();
  await end.fill("2099-11-24T09:00");
  await expect(page.getByTestId("studio-next")).toBeDisabled();
  await end.fill("");
  await publication.uncheck();
  await expect(date).toHaveCount(0);
  await publication.check();
  await expect(date).toHaveValue("2099-11-25T09:00");
  const datesRow = page.locator(".qr-settings-row").filter({ has: page.locator("summary", { hasText: "กำหนดวันที่" }) });
  await datesRow.locator("summary").click();
  await expect(datesRow.getByRole("switch")).toBeChecked();
  await expect(datesRow.getByLabel("เริ่มใช้งาน", { exact: true })).toHaveValue("2099-11-25T09:00");
  await datesRow.getByLabel("เริ่มใช้งาน", { exact: true }).fill("2099-11-26T10:30");
  await expect(date).toHaveValue("2099-11-26T10:30");
  await schedule.getByRole("combobox").selectOption("UTC");
  await expect(datesRow).toContainText("UTC");
  await datesRow.locator("summary").click();
  let submitted: Record<string, any> | undefined;
  await page.route("**/api/library", async route => {
    if (route.request().method() !== "POST") return route.fulfill({ json: { items: [], folders: [], total: 0 } });
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { ...submitted, id: "publication-test", version: 1, config: { ...submitted?.config, redirect: "http://127.0.0.1:3000/r/publication-test" } } });
  });
  await memberDesign(page);
  await expect(page.locator(".download-primary")).toHaveCount(0);
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(0);
  await saveAndReopen(page);
  expect(submitted?.config.mode).toBe("dynamic");
  expect(submitted?.config.properties.validity).toEqual({ enabled: true, startsAt: "2099-11-26T10:30", endsAt: "" });
  expect(submitted?.config.properties.schedule).toMatchObject({ enabled: false, timeZone: "UTC" });
  await memberContent(page);
  await expect(date).toHaveValue("2099-11-26T10:30");
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${width}`).toBe(true);
      await expect(schedule.locator('input[type="datetime-local"]').first()).toHaveValue("2099-11-26T10:30");
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await schedule.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `docs/screenshots/publication-date-${info.project.name}.png`, scale: "css", animations: "disabled" });
});

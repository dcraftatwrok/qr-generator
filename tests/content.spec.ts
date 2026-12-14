import { saveAndReopen } from "./helpers/studio";
import { savedPayload } from "../src/domain/qr-library";
import { test, expect } from "@playwright/test";
import { memberContent, memberKind, memberDesign } from "./helpers/studio";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { readFile } from "node:fs/promises";

// Isolated content/rendering regression: simulate the access endpoint only.
// Real cookies and gate-to-auth return are verified separately in auth-live.spec.ts.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/qr/access", route => route.fulfill({ json: { allowed: true } }));
});
async function activateMemberUI(page: import("@playwright/test").Page) {
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".type-lock")).toHaveCount(0);
}
const linkKinds = ["image", "vcardPlus", "video", "links", "social", "mp3", "business", "coupon", "app", "landing", "product", "menu", "feedback", "playlist"];
test("member type grid exposes every type, supports keyboard, preserves input and fits viewports", async ({ page }, info) => {
  await page.goto("/");
  await activateMemberUI(page);
  const track = page.locator("#qr-types");
  await expect(track.getByRole("button")).toHaveCount(23);
  const first = track.locator('[data-kind="url"]');
  const box = await first.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(100);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await first.focus();
  await first.press("End");
  await expect(track.locator('[data-kind="barcode"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(track.locator('[data-kind="barcode"]')).toHaveAttribute("aria-pressed", "true");
  await memberContent(page);
  await page.locator("#content-value").fill("ABC-123");
  await page.locator("#language").selectOption("en");
  await expect(page.locator("#content-value")).toHaveValue("ABC-123");
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator("#language").selectOption("th");
  await memberKind(page, "pdf");
  await expect(track.locator('[data-kind="pdf"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#pdf-source").selectOption("url");
  await page.locator("#pdf-url").fill("https://example.com/catalog.pdf");
  await memberKind(page, "barcode");
  await expect(track.locator('[data-kind="barcode"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#content-value")).toHaveValue("ABC-123");
  await memberDesign(page);
  await page.goto("/"); await activateMemberUI(page);
  await expect(track.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByTestId("studio-step-2")).toBeDisabled();
  await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeLessThan(8);
  await memberKind(page, "pdf");
  await expect(track.locator('[data-kind="pdf"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#pdf-title")).toHaveValue("");
  await page.setViewportSize({ width: info.project.name === "mobile" ? 390 : 1440, height: 1050 });
  await page.goto("/");
  await activateMemberUI(page);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".download-primary")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("content-types.png"), fullPage: true, scale: "css" });
});

test("new forms export scannable payloads and never fetch linked files", async ({ page }) => {
  test.setTimeout(120000);
  const remote: string[] = [];
  page.on("request", request => { if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== "127.0.0.1") remote.push(request.url()); });
  await page.goto("/");
  await activateMemberUI(page);
  const select = (kind: string) => memberKind(page, kind);
  const fill = async (key: string, value: string) => page.locator(`#content-${key}`).fill(value);
  await page.route('**/api/library',async r=>{const body=r.request().postDataJSON();await r.fulfill({status:201,json:{...body,id:'11111111-1111-4111-8111-111111111111',version:1}});});
  await page.route('**/api/library/11111111-1111-4111-8111-111111111111',async r=>{if(r.request().method()!=='PATCH')return r.fallback();const body=r.request().postDataJSON();await r.fulfill({json:{...body,id:'11111111-1111-4111-8111-111111111111',version:body.version+1}});});
  async function decode(expected: string) {
    await memberDesign(page);
    if(expected.startsWith("WIFI:"))await expect(page.locator("#wifi-save-hint")).toBeVisible();
    const saved=await saveAndReopen(page);
    expect(savedPayload(saved.config).data).toBe(expected);
    await memberContent(page);
  }
  for (const kind of linkKinds) {
    await select(kind);
    await expect(page.getByTestId("studio-next")).toBeDisabled();
    await fill("value", `https://example.com/${kind}`);
    await expect(page.getByTestId("studio-next")).toBeEnabled();
    if (kind === "image") await decode(`https://example.com/${kind}`);
  }
  await select("wifi");
  await fill("ssid", "Cafe;A"); await fill("password", "p:a;ss,word");
  await decode("WIFI:T:WPA;S:Cafe\\;A;P:p\\:a\\;ss\\,word;;");
  await page.locator("#content-security").selectOption("nopass");
  await expect(page.locator("#content-password")).toHaveCount(0);
  await decode("WIFI:T:nopass;S:Cafe\\;A;;");
  await select("vcard"); await fill("firstName", "สมชาย"); await fill("lastName", "ใจดี"); await fill("phone", "+66812345678");
  await decode("BEGIN:VCARD\r\nVERSION:3.0\r\nN:ใจดี;สมชาย;;;\r\nFN:สมชาย ใจดี\r\nTEL;TYPE=CELL:+66812345678\r\nEND:VCARD");
  await select("email"); await fill("email", "test@example.com"); await fill("subject", "ชา & Tea"); await fill("body", "Hello\n你好");
  await decode(`mailto:test@example.com?subject=${encodeURIComponent("ชา & Tea")}&body=${encodeURIComponent("Hello\r\n你好")}`);
  await select("whatsapp"); await fill("phone", "+66812345678"); await fill("body", "สวัสดี");
  await decode(`https://wa.me/66812345678?text=${encodeURIComponent("สวัสดี")}`);
  await select("sms"); await fill("phone", "+66812345678"); await fill("body", "Hi & hello");
  await decode("sms:+66812345678?body=Hi%20%26%20hello");
  await select("barcode"); await fill("value", "ABC-123"); await decode("ABC-123");
  await select("pdf"); await page.locator("#pdf-source").selectOption("url"); await page.locator("#pdf-url").fill("javascript:alert(1)"); await expect(page.getByTestId("studio-next")).toBeDisabled();
  expect(remote).toEqual([]);
});

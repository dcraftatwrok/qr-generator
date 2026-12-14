import { test, expect } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { readFile } from "node:fs/promises";

const languages = [
  { locale: "th", headline: "ทุกไอเดีย เริ่มที่การสแกน", text: "ข้อความ", png: "ดาวน์โหลด PNG", svg: "ดาวน์โหลด SVG", required: "ใส่ข้อความเพื่อสร้าง QR", success: "ดาวน์โหลด PNG แล้ว", invalid: "ใช้ URL ที่ขึ้นต้นด้วย", reset: "เริ่มต้นใหม่" },
  { locale: "en", headline: "Every idea starts with a scan", text: "Text", png: "Download PNG", svg: "Download SVG", required: "Enter text to create a QR code.", success: "PNG downloaded.", invalid: "Use a URL starting with", reset: "Start over" },
  { locale: "zh-CN", headline: "每个创意，从扫码开始", text: "文字", png: "下载 PNG", svg: "下载 SVG", required: "请输入文字以生成二维码。", success: "PNG 已下载", invalid: "链接必须以", reset: "重新开始" },
];

test("language switches preserve QR data and design, localize errors and export Unicode", async ({ page }) => {
  const errors: string[] = [];
  const externalRequests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.url().startsWith("http") && new URL(request.url()).hostname !== "127.0.0.1") externalRequests.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: languages[0].text, exact: true }).click();
  const content = 'สวัสดี Hello 你好 中文 👋\n<img src=x onerror=alert(1)>';
  await page.locator("#payload").fill(content);
  await page.getByRole("button", { name: "สีม่วง", exact: true }).click();
  await page.getByRole("button", { name: "มน", exact: true }).click();
  await page.locator("#size").selectOption("512");

  for (const language of languages) {
    await page.locator("#language").selectOption(language.locale);
    await expect(page.locator("html")).toHaveAttribute("lang", language.locale);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(language.headline);
    await expect(page.locator("#payload")).toHaveValue(content);
    await expect(page.locator("#size")).toHaveValue("512");
    await expect(page.locator(".color-value")).toHaveText("#6044B5");
    await expect(page.getByTestId("shape-rounded")).toHaveAttribute("aria-pressed", "true");
    const button = page.getByRole("button", { name: language.png, exact: true });
    await expect(button).toBeEnabled();
    const pending = page.waitForEvent("download");
    await button.click();
    const png = PNG.sync.read(await readFile((await (await pending).path())!));
    expect(png.width).toBe(512);
    expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(content);
    await expect(page.getByRole("status")).toContainText(language.success);
    expect(await page.locator("main img").count()).toBe(0);
  }

  // A status already shown must also translate, without another download.
  await page.locator("#language").selectOption("en");
  await expect(page.getByRole("status")).toContainText("PNG downloaded.");
  await page.locator("#payload").fill("");
  for (const language of languages) {
    await page.locator("#language").selectOption(language.locale);
    await expect(page.locator("#payload-help")).toHaveText(language.required);
    await expect(page.getByRole("button", { name: language.png, exact: true })).toBeDisabled();
    await page.getByRole("button", { name: language.reset, exact: true }).click();
    await expect(page.locator("#language")).toHaveValue(language.locale);
    await page.locator("#payload").fill("javascript:alert(1)");
    await expect(page.locator("#payload-help")).toContainText(language.invalid);
    await page.getByRole("button", { name: language.text, exact: true }).click();
  }
  expect(errors).toEqual([]);
  expect(externalRequests).toEqual([]);
});

test("local fonts and translated layouts work at small, tablet and desktop widths", async ({ page }, testInfo) => {
  await page.goto("/");
  for (const language of languages) {
    await page.locator("#language").selectOption(language.locale);
    await expect(page.getByRole("button", { name: language.png, exact: true })).toBeEnabled();
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(page.locator("#language")).toBeVisible();
    }
    await page.setViewportSize({ width: testInfo.project.name === "mobile" ? 390 : 1440, height: 1000 });
    await page.screenshot({ path: testInfo.outputPath(`studio-${language.locale}.png`), fullPage: true });
  }
  const fonts = await page.evaluate(async () => {
    const samples = [["Noto Sans Variable", "Hello"], ["Noto Sans Thai Variable", "สวัสดี"], ["Noto Sans SC Variable", "你好"]];
    return Promise.all(samples.map(async ([family, sample]) => {
      const loaded = await document.fonts.load(`16px "${family}"`, sample);
      return loaded.length > 0 && loaded.every(font => font.status === "loaded");
    }));
  });
  expect(fonts).toEqual([true, true, true]);
});

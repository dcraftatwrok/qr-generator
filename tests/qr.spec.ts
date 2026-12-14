import { test, expect } from "@playwright/test";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { readFile } from "node:fs/promises";

test("custom QR color reaches preview and exports, survives locale changes and resets", async ({ page }, testInfo) => {
  await page.goto("/");
  const picker = page.getByLabel("เลือกสีเอง", { exact: true });
  await picker.fill("#71354a");
  await expect(page.locator(".swatch[aria-pressed=true]")).toHaveCount(0);
  await expect(page.locator(".design-grid .color-value")).toHaveText("#71354A");
  const pngButton = page.getByRole("button", { name: "ดาวน์โหลด PNG" });
  await expect(pngButton).toBeEnabled();
  expect(await page.getByTestId("qr-preview").innerHTML()).toContain('#71354a');
  const pngDownload = page.waitForEvent("download");
  await pngButton.click();
  const png = PNG.sync.read(await readFile((await (await pngDownload).path())!));
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe("https://example.com/");
  let hasColor = false;
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i] === 113 && png.data[i + 1] === 53 && png.data[i + 2] === 74) { hasColor = true; break; }
  }
  expect(hasColor).toBe(true);
  const svgDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: /ดาวน์โหลด SVG/ }).click();
  expect(await readFile((await (await svgDownload).path())!, "utf8")).toContain('#71354a');
  await page.getByTestId("frame-boutique").click();
  await expect(page.locator("#frame-color")).toHaveValue("#164c42");
  for (const [locale, label] of [["en", "Custom color"], ["zh-CN", "自定义颜色"], ["th", "เลือกสีเอง"]]) {
    await page.locator("#language").selectOption(locale);
    await expect(page.locator("#qr-color")).toHaveAccessibleName(label);
    await expect(page.locator("#qr-color")).toHaveValue("#71354a");
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator("#qr-color").fill("#6044b5");
  await expect(page.getByRole("button", { name: "สีม่วง", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "เริ่มต้นใหม่" }).click();
  await expect(page.locator("#qr-color")).toHaveValue("#172b36");
  await expect(pngButton).toBeEnabled();
  await page.locator("#qr-color").focus();
  await expect(page.locator("#qr-color")).toBeFocused();
  await page.setViewportSize({ width: testInfo.project.name === "mobile" ? 390 : 1440, height: 1000 });
  await page.screenshot({ path: testInfo.outputPath("custom-qr-color.png"), fullPage: true });
});

test("website QR exports a decodable PNG and SVG, invalid data cannot export", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const pngButton = page.getByRole("button", { name: "ดาวน์โหลด PNG" });
  await expect(pngButton).toBeEnabled();
  await page.locator("#payload").fill("https://example.com/qr?hello=world&n=2");
  await expect(pngButton).toBeEnabled();
  const downloadPromise = page.waitForEvent("download");
  await pngButton.click();
  const download = await downloadPromise;
  const path = await download.path();
  const png = PNG.sync.read(await readFile(path!));
  expect(png.width).toBe(1024);
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe("https://example.com/qr?hello=world&n=2");
  const svgPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /ดาวน์โหลด SVG/ }).click();
  const svg = await readFile((await (await svgPromise).path())!, "utf8");
  expect(svg).toContain("<svg");
  expect(svg).toContain('width="1024"');
  await page.locator("#payload").fill("javascript:alert(1)");
  await expect(pngButton).toBeDisabled();
  await expect(page.locator("#payload")).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "เริ่มต้นใหม่" }).click();
  await expect(pngButton).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("studio.png"), fullPage: true });
  expect(errors).toEqual([]);
});

test("Thai text survives export with rounded colored dots", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ข้อความ", exact: true }).click();
  const pngButton = page.getByRole("button", { name: "ดาวน์โหลด PNG" });
  await expect(pngButton).toBeDisabled();
  const text = "สวัสดี 👋\nQR ของฉัน & คุณ";
  await page.locator("#payload").fill(text);
  await page.getByRole("button", { name: "สีม่วง", exact: true }).click();
  await page.getByRole("button", { name: "มน", exact: true }).click();
  await page.locator("#size").selectOption("512");
  await expect(pngButton).toBeEnabled();
  const downloadPromise = page.waitForEvent("download");
  await pngButton.click();
  const download = await downloadPromise;
  const png = PNG.sync.read(await readFile((await download.path())!));
  expect(png.width).toBe(512);
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(text);
});

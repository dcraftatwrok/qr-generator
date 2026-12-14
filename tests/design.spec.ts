import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import jsQR from "jsqr";

async function download(page: Page, extension: "png" | "svg") {
  const button = page.getByRole("button", { name: new RegExp(`ดาวน์โหลด ${extension.toUpperCase()}`) });
  await expect(button).toBeEnabled();
  const event = page.waitForEvent("download");
  await button.click();
  return readFile((await (await event).path())!);
}

test("business frames export the same decodable PNG and SVG artwork", async ({ page }, testInfo) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:3000/")) external.push(request.url()); });
  await page.goto("/");
  const payload = "https://example.com/1234?brand=atelier&lang=th";
  await page.locator("#payload").fill(payload);
  for (const [index, frame] of ["minimal", "boutique", "envelope", "placard", "hand", "sketch", "beer", "scooter", "coffee"].entries()) {
    await page.getByTestId(`frame-${frame}`).click();
    await page.locator("#business-name").fill("ATELIER & CO. 精品");
    await page.locator("#frame-caption").fill("สแกนเพื่อค้นพบสิ่งพิเศษ ✨");
    const size = [512, 1024, 2048][index % 3];
    await page.locator("#size").selectOption(String(size));
    const png = PNG.sync.read(await download(page, "png"));
    expect([png.width, png.height]).toEqual([size, size]);
    expect(jsQR(new Uint8ClampedArray(png.data), size, size)?.data).toBe(payload);
    const svg = (await download(page, "svg")).toString("utf8");
    expect(svg).toContain('href="data:image/png;base64,');
    expect(svg).not.toContain("<script");
    // Rasterize the exported file independently, then decode the full framed QR.
    const base64 = await page.evaluate(async source => {
      const url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
      try {
        const img = new Image(); img.src = url; await img.decode();
        const canvas = document.createElement("canvas"); canvas.width = img.width; canvas.height = img.height;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        return canvas.toDataURL("image/png").split(",")[1];
      } finally { URL.revokeObjectURL(url); }
    }, svg);
    const fromSVG = PNG.sync.read(Buffer.from(base64, "base64"));
    expect(jsQR(new Uint8ClampedArray(fromSVG.data), fromSVG.width, fromSVG.height)?.data).toBe(payload);
    expect(Buffer.compare(png.data, fromSVG.data)).toBe(0);
    await page.locator(".qr-paper").screenshot({ path: testInfo.outputPath(`${frame}-artwork.png`) });
  }
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test("frame text is bounded and inert; locale, fast edits, reset and narrow layouts work", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.getByTestId("frame-envelope").click();
  await page.locator("#business-name").fill("A".repeat(100));
  await expect(page.locator("#business-name")).toHaveValue("A".repeat(28));
  await page.locator("#frame-caption").fill("字".repeat(100));
  await expect(page.locator("#frame-caption")).toHaveValue("字".repeat(40));
  const literal = '<img src=x onerror="alert(1)">';
  await page.locator("#frame-caption").fill(literal);
  await page.locator("#language").selectOption("en");
  await expect(page.locator("#frame-caption")).toHaveValue(literal);
  await expect(page.getByTestId("frame-envelope")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#language").selectOption("th");
  const svg = (await download(page, "svg")).toString("utf8");
  expect(svg).not.toContain("onerror");
  expect(await page.locator('[src="x"]').count()).toBe(0);
  await page.locator("#payload").fill("javascript:alert(1)");
  await expect(page.getByRole("button", { name: "ดาวน์โหลด PNG" })).toBeDisabled();
  await page.locator("#payload").fill("https://example.com/final");
  await page.locator("#business-name").fill("ATELIER & CO.");
  await page.locator("#frame-caption").fill("สแกนเพื่อค้นพบสิ่งพิเศษ");
  await page.getByTestId("frame-boutique").click();
  await page.getByTestId("frame-envelope").click();
  const png = PNG.sync.read(await download(page, "png"));
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe("https://example.com/final");
  for (const locale of ["th", "en", "zh-CN"]) {
    await page.locator("#language").selectOption(locale);
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator("#language").selectOption("th");
  await page.setViewportSize({ width: testInfo.project.name === "mobile" ? 390 : 1440, height: 1100 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath("business-studio.png"), fullPage: true });
  await page.getByRole("button", { name: "เริ่มต้นใหม่" }).click();
  await expect(page.getByTestId("frame-none")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("frame-minimal").click();
  await expect(page.locator("#business-name")).toHaveValue("");
  await expect(page.locator("#frame-caption")).toHaveValue("สแกนเพื่อค้นพบสิ่งพิเศษ");
});

test("dense Unicode content stays decodable in a small rounded frame with empty labels", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ข้อความ", exact: true }).click();
  const payload = "ก".repeat(260) + "中文👋";
  await page.locator("#payload").fill(payload);
  await page.getByTestId("frame-boutique").focus();
  await page.keyboard.press("Space");
  await expect(page.getByTestId("frame-boutique")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#frame-caption").fill("");
  await page.getByRole("button", { name: "มน", exact: true }).click();
  await page.getByRole("button", { name: "สีเขียว", exact: true }).click();
  await page.locator("#size").selectOption("512");
  const png = PNG.sync.read(await download(page, "png"));
  expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe(payload);
});

test("Boutique frame color is independent, exported, retained across locales and reset", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("frame-boutique").click();
  await page.getByRole("button", { name: "สีกรอบ #49325c", exact: true }).click();
  await expect(page.locator("#frame-color")).toHaveValue("#49325c");
  await expect(page.locator(".design-grid .color-value")).toHaveText("#172B36");
  for (const color of ["#49325c", "#f0e6d4", "#ffccdd"]) {
    await page.locator("#frame-color").fill(color);
    const png = PNG.sync.read(await download(page, "png"));
    expect([...png.data.subarray(0, 3)]).toEqual([1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)));
    expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toBe("https://example.com/");
    const svg = (await download(page, "svg")).toString("utf8");
    expect(svg).toContain(`fill="${color}"`);
    expect(svg.toLowerCase()).toContain('fill="#172b36"');
  }
  await page.locator("#language").selectOption("en");
  await expect(page.locator("#frame-color")).toHaveValue("#ffccdd");
  await page.getByTestId("frame-coffee").click();
  await expect(page.locator("#frame-color")).toHaveCount(0);
  await page.getByTestId("frame-boutique").click();
  await expect(page.locator("#frame-color")).toHaveValue("#ffccdd");
  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByTestId("frame-boutique").click();
  await expect(page.locator("#frame-color")).toHaveValue("#164c42");
});

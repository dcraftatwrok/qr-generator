import { test, expect } from "@playwright/test";
import { memberContent, memberDesign } from "./helpers/studio";

test("guests can use two types and locked choices open an accessible prompt without losing work", async ({ page, request }, info) => {
  const access = await request.get("/api/qr/access");
  expect(access.status()).toBe(401);
  expect(await access.json()).toEqual({ allowed: false });
  expect(access.headers()["cache-control"]).toContain("no-store");
  await page.goto("/");
  const track = page.locator("#qr-types");
  await expect(track.locator(".type-lock")).toHaveCount(21);
  await expect(track.locator('[data-kind="url"] .type-lock')).toHaveCount(0);
  await expect(track.locator('[data-kind="text"] .type-lock')).toHaveCount(0);
  await track.getByRole("button", { name: "ข้อความ", exact: true }).click();
  await page.locator("#payload").fill("งานเดิมของฉัน");
  await page.locator("#qr-color").fill("#71354a");
  const pdf = track.getByRole("button", { name: "PDF", exact: true });
  await pdf.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("สร้าง QR สำหรับ PDF");
  await expect(page.locator("#content-value")).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "เข้าสู่ระบบ", exact: true })).toBeFocused();
  // Native dialog keeps keyboard focus out of the underlying page.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(pdf).toBeFocused();
  await expect(page.locator("#payload")).toHaveValue("งานเดิมของฉัน");
  await expect(page.locator("#qr-color")).toHaveValue("#71354a");
  await expect(page.getByRole("button", { name: "ดาวน์โหลด PNG" })).toBeEnabled();
  await pdf.click();
  await page.screenshot({ path: info.outputPath("login-gate.png"), scale: "css" });
  if (info.project.name === "mobile") {
    const box = await dialog.boundingBox();
    expect(Math.abs(box!.y + box!.height - page.viewportSize()!.height)).toBeLessThan(2);
  }
  await dialog.getByRole("link", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?lang=th&type=pdf$/);
  await page.getByRole("link", { name: "ลงทะเบียน", exact: true }).click();
  await expect(page).toHaveURL(/\/register\?lang=th&type=pdf$/);
  await page.getByRole("link", { name: "กลับไปสร้าง QR", exact: true }).click();
  await expect(page.locator('#qr-types [data-kind="text"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#payload")).toHaveValue("งานเดิมของฉัน");
  await expect(page.locator("#qr-color")).toHaveValue("#71354a");
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  // Every member type asks before exposing fields.
  const kinds = await track.locator('[aria-haspopup="dialog"]').evaluateAll(els => els.map(el => el.getAttribute("data-kind")!));
  for (const kind of kinds) {
    await track.locator(`[data-kind="${kind}"]`).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "ปิด", exact: true }).click();
  }
});

test("direct type links stay gated and return types are allowlisted", async ({ page }) => {
  await page.goto("/?type=wifi&lang=en");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("#content-password")).toHaveCount(0);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator('#qr-types [data-kind="url"]')).toHaveAttribute("aria-pressed", "true");
  await page.goto("/login?lang=en&type=https%3A%2F%2Fevil.example&next=https%3A%2F%2Fevil.example");
  await expect(page.getByRole("link", { name: "Sign up", exact: true })).toHaveAttribute("href", "/register?lang=en");
});

test("an expired session blocks saving and preserves the member draft", async ({ page }) => {
  let allowed = true;
  await page.route("**/api/qr/access", route => route.fulfill({ status: allowed ? 200 : 401, json: { allowed } }));
  await page.goto("/");
  await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".type-lock")).toHaveCount(0);
  await page.locator('#qr-types [data-kind="pdf"]').click();
  await expect(page.locator('#qr-types [data-kind="pdf"]')).toHaveAttribute("aria-pressed", "true");
  await memberContent(page);
  await page.locator("#pdf-source").selectOption("url");
  await page.locator("#pdf-url").fill("https://example.com/file.pdf");
  await page.locator("#pdf-title").fill("Member PDF");
  await page.route("**/api/library", route=>route.fulfill({status:401,json:{code:"unauthorized"}}));
  await memberDesign(page);allowed=false;
  await page.getByTestId("studio-save").click();
  await expect(page.locator(".member-save-action [role=alert]")).toBeVisible();
  await expect(page).not.toHaveURL(/my-qr/);
  await expect(page.locator("#pdf-url")).toHaveValue("https://example.com/file.pdf");
  await expect(page.locator(".download-primary")).toHaveCount(0);
});

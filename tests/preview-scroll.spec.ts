import { test, expect } from "@playwright/test";
import { memberContent, memberDesign } from "./helpers/studio";

for (const member of [false, true]) {
  test(`${member ? "member" : "guest"} preview follows page scroll and keeps all controls reachable`, async ({ page }) => {
    // Layout fixture only; no synthetic accounts or persisted QR data.
    await page.route("**/api/qr/access", route => route.fulfill({ json: { allowed: member } }));
    await page.setViewportSize({ width: 1440, height: 650 });
    await page.goto("/");
    await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    if (member) await expect(page.locator(".shell-body")).toHaveCSS("margin-left", "240px");
    if (member) { await memberContent(page); await memberDesign(page); }
    const panel = page.locator(".preview-panel");
    const editor = page.locator(member ? ".member-flow-editor" : ".editor");
    await expect(panel).toHaveCSS("position", "sticky");
    const start = await panel.evaluate(el => el.getBoundingClientRect().top + window.scrollY);
    // Stay inside the editor's sticky range; the shorter member design step
    // correctly releases the panel once the editor ends.
    const travel = (await editor.boundingBox())!.height - (await panel.boundingBox())!.height - 16;
    expect(travel).toBeGreaterThan(20);
    let previousEditorTop = Infinity;
    for (const offset of [travel * .25, travel * .65]) {
      await page.evaluate(y => window.scrollTo(0, y), start + offset);
      await expect.poll(async () => Math.round((await panel.boundingBox())!.y)).toBe(16);
      const box = (await panel.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(634);
      const editorTop = (await editor.boundingBox())!.y;
      expect(editorTop).toBeLessThan(previousEditorTop);
      previousEditorTop = editorTop;
    }
    const lastAction=member ? panel.locator(".member-edit-content") : panel.locator(".reset");
    await lastAction.focus();await expect(lastAction).toBeFocused();
    const actionBox=(await lastAction.boundingBox())!;
    expect(actionBox.y).toBeGreaterThanOrEqual(16);expect(actionBox.y+actionBox.height).toBeLessThanOrEqual(634);
    await panel.evaluate(el => { el.scrollTop = 0; });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeGreaterThan(16);
    await expect(page.getByTestId("qr-preview").locator("svg")).toHaveCount(1);

    // Container-width and phone breakpoints both release sticky/inner scrolling.
    for (const width of member ? [1024, 390] : [390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(panel).toHaveCSS("position", "static");
      await expect(panel).toHaveCSS("max-height", "none");
      await expect(panel).toHaveCSS("overflow-y", "visible");
      await page.evaluate(() => window.scrollTo(0, 0));
      const before = (await panel.boundingBox())!.y;
      await page.evaluate(() => window.scrollTo(0, 160));
      await expect.poll(async () => Math.round(before - (await panel.boundingBox())!.y)).toBe(160);
      const previewBox = (await panel.boundingBox())!, editorBox = (await editor.boundingBox())!;
      expect(previewBox.y + previewBox.height).toBeLessThanOrEqual(editorBox.y + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}

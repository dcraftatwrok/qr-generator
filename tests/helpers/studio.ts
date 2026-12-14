import { expect, type Page } from "@playwright/test";

export async function memberContent(page: Page) {
  if (await page.getByTestId("studio-step-2").isDisabled()) {
    await page.locator('#qr-types [data-kind="url"]').click();
  } else {
    await page.getByTestId("studio-step-2").click();
  }
  if (!(await page.locator("#qr-name").inputValue())) await page.locator("#qr-name").fill("Test QR");
}
export async function memberKind(page: Page, kind: string) {
  await page.getByTestId("studio-step-1").click();
  const button = page.locator(`#qr-types [data-kind="${kind}"]`);
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".member-flow")).toHaveAttribute("data-step", "2");
  await memberContent(page);
}
export async function memberDesign(page: Page) {
  await page.getByTestId("studio-step-3").click();
}

// Editor regression tests now follow the save → real library presentation → edit flow.
// API/auth/routing are fixtures; this does not claim live database coverage.
export async function saveAndReopen(page:Page){
  const {libraryFixture}=await import('./library-fixture');
  const {PNG}=await import('pngjs');const {default:jsQR}=await import('jsqr');const {readFile}=await import('node:fs/promises');
  const {savedPayload}=await import('../../src/domain/qr-library');
  await libraryFixture(page);
  let record:any;
  const handler=async(route:import('@playwright/test').Route)=>{
    if(route.request().method()!=='GET'||!record)return route.fallback();
    const url=new URL(route.request().url());
    if(url.pathname==='/api/library')return route.fulfill({json:{items:[record],total:1,folders:[]}});
    if(url.pathname===`/api/library/${record.id}`)return route.fulfill({json:record});
    return route.fallback();
  };
  await page.route('**/api/library**',handler);
  const response=page.waitForResponse(r=>/\/api\/library(?:\/[^/?]+)?$/.test(r.url())&&['POST','PATCH'].includes(r.request().method()));
  // Set the fixture record before the browser processes the fulfilled response.
  page.on('response',async function capture(r){if(/\/api\/library(?:\/[^/?]+)?$/.test(r.url())&&['POST','PATCH'].includes(r.request().method())&&r.ok()){record={note:'',tags:[],favorite:false,folderId:null,createdAt:'2026-11-28T00:00:00Z',updatedAt:'2026-11-28T00:00:00Z',...await r.json()};page.off('response',capture);}});
  await page.getByTestId('studio-save').click();expect((await response).ok()).toBe(true);
  await expect(page).toHaveURL(/\/my-qr\?/);await expect(page.locator('.qr-list-name')).toBeVisible();
  await page.locator('.qr-row-actions > button').click();await page.getByRole('menuitem',{name:/ดาวน์โหลด|Download|下载/}).click();
  const downloading=page.waitForEvent('download');await page.getByRole('dialog').getByRole('button',{name:/PNG/}).click();
  const png=PNG.sync.read(await readFile((await(await downloading).path())!));expect(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data).toBe(savedPayload(record.config).data);
  await page.locator('.qr-list-name').click();await expect(page.getByTestId('studio-save')).toBeVisible();
  return record;
}

import { test, expect } from '@playwright/test';
import { memberContent, memberKind, memberDesign, saveAndReopen } from './helpers/studio';
import { qrPropertyMessages } from '../src/i18n/qr-property-messages';
const root = { id: '11111111-1111-4111-8111-111111111111', name: 'ร้านค้า', parentId: null };
const created = { id: '22222222-2222-4222-8222-222222222222', name: 'เมนู 你好', parentId: null };
for (const dynamic of [false, true]) test(`studio folders select/create/save/edit with dynamic=${dynamic}`, async ({ page }, info) => {
  let failLoad = true, failCreate = true;
  const folders = [root];
  await page.route('**/api/qr/access', r => r.fulfill({ json: { allowed: true } }));
  await page.route('**/api/library/url-settings', r => r.fulfill({ json: { supportsCustomURL: false } }));
  await page.route('**/api/library/folders', r => {
    if (r.request().method() === 'GET') return r.fulfill({ status: failLoad ? 503 : 200, json: failLoad ? { code: 'unavailable' } : { folders, supportsHierarchy: false } });
    if (failCreate) return r.fulfill({ status: 503, json: { code: 'unavailable' } });
    expect(r.request().postDataJSON()).toEqual({ name: created.name, parentId: null });
    folders.push(created); return r.fulfill({ status: 201, json: created });
  });
  await page.goto('/');
  await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.member-flow')).toHaveAttribute('data-step', '1');
  await memberKind(page, 'url');
  await page.locator('#payload').fill('https://example.com/menu');
  const row = page.locator('.qr-settings-row').filter({ has: page.locator('summary', { hasText: /^โฟลเดอร์$/ }) });
  await row.locator('summary').click();
  const picker = page.getByRole('combobox', { name: 'โฟลเดอร์', exact: true });
  await expect(picker).toBeDisabled();
  failLoad = false; await row.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(picker).toBeEnabled(); await picker.selectOption(root.id);
  if (dynamic) {
    const urlRow = page.locator('.qr-url-settings'); await urlRow.getByRole('switch').check();
  }
  await expect(page.locator('.qr-settings-row > summary').filter({ hasText: /^โดเมน$/ })).toHaveCount(dynamic ? 1 : 0);
  await picker.focus(); await picker.selectOption('create-folder');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('switch')).toBeDisabled();
  await dialog.getByRole('textbox').fill(created.name);
  await dialog.getByRole('button', { name: 'สร้าง', exact: true }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('textbox')).toHaveValue(created.name);
  failCreate = false; await dialog.getByRole('button', { name: 'สร้าง', exact: true }).click();
  await expect(dialog).toHaveCount(0); await expect(picker).toHaveValue(created.id); await expect(picker).toBeFocused();
  await picker.selectOption('create-folder'); await page.keyboard.press('Escape');
  await expect(picker).toHaveValue(created.id);
  for (const locale of ['th', 'en', 'zh-CN'] as const) {
    await page.locator('#language').selectOption(locale);
    await expect(page.getByRole('combobox', { name: qrPropertyMessages[locale].folder, exact: true })).toHaveValue(created.id);
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.locator('#language').selectOption('th');
  await page.setViewportSize({ width: info.project.name === 'mobile' ? 390 : 1440, height: 900 });
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `docs/screenshots/studio-folders-${dynamic ? 'dynamic' : 'static'}-${info.project.name}.png` });
  let submitted: any;
  await page.route('**/api/library', r => {
    submitted = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { ...submitted, id: 'folder-qr', version: 1, config: { ...submitted.config, ...(dynamic ? { redirect: 'http://127.0.0.1:3000/r/folder-qr' } : {}) } } });
  });
  await memberDesign(page); await saveAndReopen(page);
  expect(submitted.folderId).toBe(created.id);
  expect(submitted.config.mode).toBe(dynamic ? 'dynamic' : undefined);
  await memberContent(page); await row.locator('summary').click(); await expect(picker).toHaveValue(created.id);
});

test('actual client navigation keeps folder UI available for non-link Static QR and no-folder selection', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/qr/access', r => r.fulfill({ json: { allowed: true } }));
  await page.route('**/api/library/url-settings', r => r.fulfill({ json: { supportsCustomURL: false } }));
  await page.route('**/api/library/folders', r => r.fulfill({ json: { folders: [root], supportsHierarchy: false } }));
  await page.goto('/login');
  await page.evaluate(() => { (window as any).__clientNavigation = true; });
  await page.locator('a.brand').click();
  await expect(page).toHaveURL('http://127.0.0.1:3000/');
  expect(await page.evaluate(() => (window as any).__clientNavigation)).toBe(true);
  await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await memberKind(page, 'url');
  await expect(page.locator('.qr-settings-section').filter({has:page.locator('summary strong',{hasText:/^ข้อมูลพื้นฐาน$/})}).locator('.qr-url-settings')).toBeVisible();
  await memberKind(page, 'text'); await page.locator('#payload').fill('ทดสอบ');
  await expect(page.locator('.qr-url-settings')).toHaveCount(0);
  const row = page.locator('.qr-settings-row').filter({ has: page.locator('summary', { hasText: /^โฟลเดอร์$/ }) });
  await row.locator('summary').click();
  const picker = page.getByRole('combobox', { name: 'โฟลเดอร์', exact: true });
  await expect(picker).toBeEnabled(); await picker.selectOption(root.id); await picker.selectOption('');
  await memberDesign(page); await memberContent(page); await expect(picker).toHaveValue('');
  await expect(page.locator('.qr-settings-row > summary').filter({ hasText: /^โดเมน$|^รหัสผ่าน$/ })).toHaveCount(0);
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `docs/screenshots/studio-folders-navigation-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

import { saveAndReopen } from "./helpers/studio";
import { test, expect } from '@playwright/test';
import { memberKind, memberDesign, memberContent } from './helpers/studio';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({page}) => {
 await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:true}}));
 await page.route('**/api/library/folders',r=>r.fulfill({json:{folders:[],supportsSubfolders:false}}));
 await page.route('**/api/library/url-settings',r=>r.fulfill({json:{supportsCustomURL:false}}));
 await page.goto('/');
 await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await memberKind(page,'pdf');
});
test('PDF templates, text and source persist through steps, save and export a dynamic QR',async({page},info)=>{
 const remote:string[]=[];page.on('request',r=>{if(new URL(r.url()).hostname==='example.com')remote.push(r.url());});
 await expect(page.locator('#pdf-source')).toHaveValue('upload');
 await expect(page.getByTestId('studio-next')).toBeDisabled();
 await page.locator('#pdf-source').selectOption('url');
 await page.locator('#pdf-url').fill('https://example.com/catalog.pdf');
 await page.locator('#pdf-title').fill('คอลเลกชันใหม่ · New collection');
 await page.locator('#pdf-brand').fill('FORM & FIELD');
 await page.locator('#pdf-description').fill('รายละเอียดที่เลือกมาเพื่อคุณ\nเปิดดูแคตตาล็อกฉบับเต็มได้ด้านล่าง');
 const preview=page.getByTestId('mobile-content-preview').locator('.pdf-document-page');
 for(const [i,template] of ['folio','minimal','bold','split'].entries()){
  await page.locator('.pdf-template-option').nth(i).click();
  await expect(preview).toHaveAttribute('data-template',template);
  await expect(preview).toContainText('คอลเลกชันใหม่');
  await expect(preview).toHaveCSS('display','flex');
  await preview.screenshot({path:`docs/screenshots/pdf-${template}-${info.project.name}.png`});
 }
 await page.locator('.pdf-theme-option[data-theme="terracotta"]').click();
 await expect(preview).toHaveAttribute('data-theme','terracotta');
 for(const locale of ['th','en','zh-CN']){
  await page.locator('#language').selectOption(locale);
  for(const width of [320,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${locale}/${width}`).toBe(true);
  }
 }
 await page.locator('#language').selectOption('th');
 await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1050});
 await page.locator('.pdf-template-option').first().focus();
 await page.keyboard.press('Enter');
 await page.locator('.pdf-theme-option[data-theme="forest"]').click();
 await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready;});
 await page.screenshot({path:`docs/screenshots/pdf-editor-${info.project.name}.png`,fullPage:true,animations:'disabled'});
 await preview.screenshot({path:`docs/screenshots/pdf-template-${info.project.name}.png`});
 await page.locator('.phone-content .pdf-open-document').scrollIntoViewIfNeeded();
 expect(await page.locator('.phone-content').evaluate(el=>{
  const outer=el.getBoundingClientRect(),button=el.querySelector('.pdf-open-document')!.getBoundingClientRect();
  return button.top>=outer.top&&button.bottom<=outer.bottom+1;
 })).toBe(true);
 let saved:any;
 await page.route('**/api/library',async r=>{
  saved=r.request().postDataJSON();
  await r.fulfill({status:201,json:{...saved,id:'pdf-test',version:1,config:{...saved.config,redirect:'http://127.0.0.1:3000/r/pdf-test'}}});
 });
 await memberDesign(page);
 await expect(page.locator('.download-primary')).toHaveCount(0);
 await saveAndReopen(page);
 expect(saved.config.pdf).toMatchObject({template:'folio',theme:'forest',title:'คอลเลกชันใหม่ · New collection',source:{type:'url',url:'https://example.com/catalog.pdf'}});
 expect(saved.config.mode).toBe('dynamic');
 // PNG download and decode are checked by saveAndReopen on the library screen.
 await memberContent(page);
 await expect(page.locator('#pdf-title')).toHaveValue('คอลเลกชันใหม่ · New collection');
 expect(remote).toEqual([]);
 const mobile=info.project.name==='mobile';
 if(mobile)await page.getByRole('button',{name:'เปิดเมนู',exact:true}).click();
 const menu=mobile?page.getByRole('dialog',{name:'เมนูหลัก',exact:true}):page.locator('.member-sidebar');
 await menu.getByRole('link',{name:'สร้าง QR ใหม่',exact:true}).click();
 await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await memberKind(page,'pdf');
 await expect(page.locator('#pdf-title')).toHaveValue('');
 await expect(page.getByTestId('mobile-content-preview').locator('.pdf-document-page')).toHaveCSS('display','flex');
});
test('upload rejects disguised files, preserves sources and safely renders arbitrary text',async({page})=>{
 let calls=0;
 const bytes=Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
 await page.route('**/api/library/pdf-assets',async r=>{
  calls++;expect(r.request().headers()['content-type']).toBe('application/pdf');
  expect(r.request().postDataBuffer()).toEqual(bytes);
  await r.fulfill({status:201,json:{id:'11111111-1111-4111-8111-111111111111',name:'catalog.pdf',size:bytes.length}});
 });
 await page.locator('#pdf-file').setInputFiles({name:'fake.pdf',mimeType:'application/pdf',buffer:Buffer.from('<script>alert(1)</script>')});
 await expect(page.locator('.pdf-content-editor [role="alert"]')).toBeVisible();expect(calls).toBe(0);
 await page.locator('#pdf-file').setInputFiles({name:'catalog.pdf',mimeType:'application/pdf',buffer:bytes});
 await expect(page.locator('.pdf-uploaded')).toContainText('catalog.pdf');
 await expect(page.locator('#pdf-title')).toHaveValue('catalog');
 await expect(page.getByTestId('studio-next')).toBeEnabled();
 await page.locator('#pdf-source').selectOption('url');
 await page.locator('#pdf-url').fill('https://example.com/a.pdf');
 await page.locator('#pdf-source').selectOption('upload');
 await expect(page.locator('.pdf-uploaded')).toContainText('catalog.pdf');
 await page.locator('#pdf-source').selectOption('url');
 await expect(page.locator('#pdf-url')).toHaveValue('https://example.com/a.pdf');
 await page.locator('#pdf-title').fill('<script>window.__unsafe=true</script>');
 await expect(page.getByTestId('mobile-content-preview')).toContainText('<script>');
 expect(await page.evaluate(()=>'__unsafe' in window)).toBe(false);
 await page.locator('#pdf-url').fill('javascript:alert(1)');
 await expect(page.getByTestId('studio-next')).toBeDisabled();
 expect(calls).toBe(1);
});
test('public PDF pages reject a missing grant without sending scanners to login',async({request})=>{
 const response=await request.get('/p/catalog');
 expect(response.status()).toBe(404);
 expect(response.headers()['referrer-policy']).toBe('no-referrer');
 expect(response.headers()['cache-control']).toContain('no-store');
});
test('custom PDF colors, independent typography and navigation persist and reset',async({page},info)=>{
 const preview=page.getByTestId('mobile-content-preview').locator('.pdf-document-page');
 const appearance=page.locator('.qr-settings-section').first();
 await page.locator('#pdf-primary').fill('#124578');
 await page.locator('#pdf-accent').fill('#efdabc');
 await expect(page.locator('.pdf-theme-option[aria-pressed=true]')).toHaveCount(0);
 await expect(preview).toHaveCSS('--pdf-primary','#124578');
 await page.locator('#pdf-primary').fill('invalid');
 await expect(page.locator('#pdf-primary')).toHaveAttribute('aria-invalid','true');
 await expect(preview).toHaveCSS('--pdf-primary','#124578');
 await page.locator('#pdf-primary').fill('#124578');
 await appearance.locator('summary').filter({hasText:'แบบอักษร'}).click();
 await page.locator('#pdf-headingFont').selectOption('georgia');
 await page.locator('#pdf-bodyFont').selectOption('noto');
 await page.locator('#pdf-headingColor').fill('#293b55');
 await page.locator('#pdf-bodyColor').fill('#526173');
 await appearance.locator('summary').filter({hasText:'การตั้งค่าแถบนำทาง'}).click();
 await page.locator('#pdf-navigationColor').fill('#e8eef9');
 await expect(preview.locator('h2')).toHaveCSS('color','rgb(41, 59, 85)');
 await expect(preview.locator('.pdf-page-description')).toHaveCSS('color','rgb(82, 97, 115)');
 await expect(preview.locator('.pdf-page-top')).toHaveCSS('background-color','rgb(232, 238, 249)');
 expect(await preview.locator('h2').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Georgia');
 expect(await preview.evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Noto Sans Variable');
 for(const locale of ['th','en','zh-CN']){
  await page.locator('#language').selectOption(locale);
  for(const width of [320,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 await page.locator('#language').selectOption('th');
 await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1050});
 await page.evaluate(()=>document.fonts.ready);
 await appearance.screenshot({path:`docs/screenshots/pdf-appearance-${info.project.name}.png`,animations:'disabled',scale:'css'});
 await page.locator('.pdf-template-option').last().click();
 await expect(preview.locator('.pdf-page-top')).toHaveCSS('background-color','rgb(232, 238, 249)');
 await page.locator('.pdf-theme-option[data-theme=rose]').click();
 await expect(page.locator('#pdf-primary')).toHaveValue('#8b3653');
 await expect(page.locator('#pdf-headingFont')).toHaveValue('georgia');
 await page.locator('#pdf-primary').fill('#124578');await page.locator('#pdf-accent').fill('#efdabc');
 await page.locator('#pdf-source').selectOption('url');await page.locator('#pdf-url').fill('https://example.com/a.pdf');await page.locator('#pdf-title').fill('Custom catalog');
 let saved:any;
 await page.route('**/api/library',async r=>{saved=r.request().postDataJSON();await r.fulfill({status:201,json:{...saved,id:'pdf-colors',version:1,config:{...saved.config,redirect:'http://127.0.0.1:3000/r/pdf-colors'}}});});
 await memberDesign(page);await saveAndReopen(page);
 expect(saved.config.pdf.appearance).toEqual({primary:'#124578',accent:'#efdabc',headingFont:'georgia',bodyFont:'noto',headingColor:'#293b55',bodyColor:'#526173',navigationColor:'#e8eef9'});
 await memberContent(page);await expect(page.locator('#pdf-bodyFont')).toHaveValue('noto');
 await page.getByRole('button',{name:'คืนค่าลักษณะตามเทมเพลต',exact:true}).click();
 await expect(page.locator('#pdf-headingFont')).toHaveValue('');await expect(preview).toHaveAttribute('data-custom-navigation','false');
 await expect(page.locator('.pdf-theme-option[data-theme=rose]')).toHaveAttribute('aria-pressed','true');
});

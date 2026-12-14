import { saveAndReopen } from "./helpers/studio";
import {test,expect} from '@playwright/test';
import sharp from 'sharp';
import {memberKind,memberContent,memberDesign} from './helpers/studio';
test('cover uploads replace the artwork in every template, save and restore independently of welcome',async({page},info)=>{
 const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
 const source=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" rx="28" fill="#eee5d3"/><circle cx="500" cy="80" r="140" fill="#b4c9b0"/><rect x="56" y="64" width="220" height="16" fill="#245c4c"/><rect x="56" y="110" width="340" height="12" fill="#245c4c"/><rect x="56" y="150" width="260" height="12" fill="#245c4c"/><path d="M56 240h90v90H56z" fill="#245c4c"/></svg>');
 const png=await sharp(source).png().toBuffer(),webp=await sharp(png).webp().toBuffer();let calls=0;
 await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:true}}));
 await page.route('**/api/library/welcome-assets',r=>{const id=ids[Math.min(calls++,1)];return r.fulfill({status:201,json:{id,name:'cover.png',size:webp.length}});});
 await page.route('**/api/library/welcome-assets/*',r=>r.fulfill({contentType:'image/webp',body:webp}));
 await page.goto('/');await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await memberKind(page,'pdf');
 const editor=page.locator('.pdf-cover-editor'),preview=page.getByTestId('mobile-content-preview');
 await expect(preview.locator('.pdf-art-sheet')).toHaveCount(1);
 await editor.locator('input[type=file]').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:source});await expect(editor.getByRole('alert')).toBeVisible();expect(calls).toBe(0);
 await editor.locator('input[type=file]').setInputFiles({name:'cover.png',mimeType:'image/png',buffer:png});await expect(preview.locator('.pdf-cover-art img')).toHaveAttribute('src',`/api/library/welcome-assets/${ids[0]}`);
 await expect(page.getByRole('switch',{name:'แสดงหน้าจอต้อนรับ',exact:true})).not.toBeChecked();
 for(let i=0;i<4;i++){
  await page.locator('.pdf-template-option').nth(i).click();await expect(preview.locator('.pdf-cover-art img')).toHaveCSS('object-fit','contain');await expect(preview.locator('.pdf-art-sheet')).toHaveCount(0);
  expect(await preview.locator('.pdf-cover-art img').evaluate((e:HTMLImageElement)=>e.complete&&e.naturalWidth>0)).toBe(true);
 }
 await expect(page.locator('.pdf-template-thumb .pdf-cover-art img')).toHaveCount(4);
 await page.locator('.pdf-template-option').nth(1).click();
 for(const locale of ['th','en','zh-CN']){await page.locator('#language').selectOption(locale);for(const width of [320,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}}
 await page.locator('#language').selectOption('th');await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1050});
 await editor.screenshot({path:`docs/screenshots/pdf-cover-editor-${info.project.name}.png`,animations:'disabled',scale:'css'});
 await preview.screenshot({path:`docs/screenshots/pdf-cover-preview-${info.project.name}.png`,animations:'disabled',scale:'css'});
 await editor.locator('input[type=file]').setInputFiles({name:'cover.png',mimeType:'image/png',buffer:png});await expect(preview.locator('.pdf-cover-art img')).toHaveAttribute('src',`/api/library/welcome-assets/${ids[1]}`);
 await page.locator('#pdf-source').selectOption('url');await page.locator('#pdf-url').fill('https://example.com/a.pdf');await page.locator('#pdf-title').fill('Catalog');
 let saved:any;await page.route('**/api/library',async r=>{saved=r.request().postDataJSON();await r.fulfill({status:201,json:{...saved,id:'cover-test',version:1,config:{...saved.config,redirect:'http://127.0.0.1:3000/r/cover-test'}}});});
 await memberDesign(page);await saveAndReopen(page);expect(saved.config.pdf.cover).toEqual({id:ids[1],name:'cover.png',size:webp.length});expect(saved.config.pdf.welcome).toBeUndefined();
 await memberContent(page);await editor.getByRole('button',{name:'ลบรูปภาพ',exact:true}).click();await expect(preview.locator('.pdf-cover-art')).toHaveCount(0);await expect(preview.locator('.pdf-art-sheet')).toHaveCount(1);expect(calls).toBe(2);
 const mobile=info.project.name==='mobile';if(mobile)await page.getByRole('button',{name:'เปิดเมนู',exact:true}).click();
 const menu=mobile?page.getByRole('dialog',{name:'เมนูหลัก',exact:true}):page.locator('.member-sidebar');
 await menu.getByRole('link',{name:'สร้าง QR ใหม่',exact:true}).click();await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await memberKind(page,'pdf');
 await expect(page.locator('.pdf-cover-editor')).toBeVisible();await expect(page.getByTestId('mobile-content-preview').locator('.pdf-art-sheet')).toHaveCount(1);await expect(page.locator('.pdf-cover-art')).toHaveCount(0);
});

import {test,expect} from '@playwright/test';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {qrShapes,logoPresets} from '../src/domain/qr-decoration';
import {memberKind,memberDesign} from './helpers/studio';
async function decode(page:import('@playwright/test').Page,format:'png'|'svg'='png'){
 const button=page.locator(format==='png'?'.download-primary':'.download-secondary');
 await expect(button).toBeEnabled();const waiting=page.waitForEvent('download');await button.click();const file=await(await waiting).path();const bytes=await readFile(file!);
 const png=PNG.sync.read(format==='png'?bytes:await sharp(bytes).png().toBuffer());
 return jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data;
}
test('all shapes and logos decode in exported PNG and SVG, upload validates and resets',async({page},info)=>{
 test.setTimeout(180000);await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:false}}));await page.goto('/');
 await page.locator('select').filter({has:page.locator('option[value="512"]')}).selectOption('512');
 await page.getByTestId('logo-link').click();
 for(const shape of qrShapes){await page.getByTestId(`shape-${shape}`).click();expect(await decode(page),shape).toBe('https://example.com/');expect(await decode(page,'svg'),`${shape} SVG`).toBe('https://example.com/');}
 await page.getByTestId('shape-square').click();
 for(const id of logoPresets){await page.getByTestId(`logo-${id}`).click();expect(await decode(page),id).toBe('https://example.com/');}
 const png=await sharp({create:{width:200,height:100,channels:4,background:'#ed4455'}}).png().toBuffer();
 await page.locator('#qr-logo-upload').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:png});await expect(page.locator('.qr-logo-upload img')).toBeVisible();expect(await decode(page)).toBe('https://example.com/');
 const jpeg=await sharp(png).flatten({background:'#ffffff'}).jpeg().toBuffer();await page.locator('#qr-logo-upload').setInputFiles({name:'logo.jpg',mimeType:'image/jpeg',buffer:jpeg});await expect(page.locator('.qr-logo-upload img')).toBeVisible();expect(await decode(page,'svg')).toBe('https://example.com/');
 for(const f of [{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('<svg/>')},{name:'huge.png',mimeType:'image/png',buffer:Buffer.alloc(2*1024*1024+1)}]){await page.locator('#qr-logo-upload').setInputFiles(f);await expect(page.locator('.qr-decoration-picker [role=alert]')).toBeVisible();await expect(page.locator('.qr-logo-upload img')).toBeVisible();}
 for(const lang of ['th','en','zh-CN']){await page.locator('#language').selectOption(lang);for(const width of [320,375,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang}/${width}`).toBe(true);}}
 await page.locator('#language').selectOption('th');await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1000});await page.getByTestId('logo-link').click();await page.getByTestId('shape-heart').click();await expect(page.locator('.download-primary')).toBeEnabled();await page.evaluate(()=>document.fonts.ready);await page.locator('.qr-decoration-picker').scrollIntoViewIfNeeded();await page.screenshot({path:`docs/screenshots/qr-decoration-${info.project.name}.png`});
 await page.getByRole('button',{name:'เริ่มต้นใหม่',exact:true}).click();await expect(page.getByTestId('shape-square')).toHaveAttribute('aria-pressed','true');await expect(page.locator('.qr-logo-upload img')).toHaveCount(0);expect(await decode(page)).toBe('https://example.com/');
});
test('member uses one save action, keeps input on failure, then navigates to library',async({page},info)=>{
 await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:true}}));await page.route('**/api/library/folders',r=>r.fulfill({json:{folders:[],supportsHierarchy:false}}));await page.goto('/');await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await expect(page.locator('.member-flow')).toBeVisible();await memberKind(page,'url');await page.locator('#payload').fill('https://example.com/menu');await page.locator('#qr-name').fill('Menu');
 await expect(page.locator('.qr-property-editor')).toContainText('องค์ประกอบ');await expect(page.locator('.qr-property-editor')).toContainText('โฟลเดอร์');await memberDesign(page);await page.getByTestId('shape-heart').click();await page.getByTestId('logo-link').click();await expect(page.locator('.download-primary')).toHaveCount(0);await expect(page.locator('.qr-save-card')).toHaveCount(0);
 await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>{scrollTo(0,0);return document.fonts.ready;});if(info.project.name==='desktop')await expect(page.locator('.member-shell > .shell-body')).toHaveCSS('margin-left','240px');await page.screenshot({path:`docs/screenshots/qr-member-actual-${info.project.name}.png`,animations:'disabled',scale:'css'});
 let body:any;let fails=true;
 await page.route('**/api/library',async r=>{body=r.request().postDataJSON();await r.fulfill({status:fails?503:201,json:fails?{code:'unavailable'}:{...body,id:'11111111-1111-4111-8111-111111111111',version:1}});});
 // Mock only the destination document: this test does not authenticate against cloud.
 await page.route('**/my-qr?*',r=>r.fulfill({contentType:'text/html',body:'<html><body>My QR codes</body></html>'}));
 await page.getByTestId('studio-save').click();await expect(page.locator('.member-save-action [role=alert]')).toBeVisible();await expect(page.locator('#payload')).toHaveValue('https://example.com/menu');expect(body.config.logo).toEqual({type:'preset',id:'link'});expect(body.config.shape).toBe('heart');expect(body.config.mode).toBeUndefined();
 fails=false;await page.getByTestId('studio-save').click();await expect(page).toHaveURL(/\/my-qr\?lang=th&saved=11111111/);
});
test('decorated dense Unicode and frames remain readable at all export sizes',async({page})=>{
 test.setTimeout(120000);await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:false}}));await page.goto('/');await page.locator('#qr-types [data-kind=text]').click();const payload='ทดสอบ你好🌷'.repeat(20);await page.locator('#payload').fill(payload);await page.locator('select').filter({has:page.locator('option[value="512"]')}).selectOption('512');await page.getByTestId('logo-link').click();
 for(const shape of qrShapes){await page.getByTestId(`shape-${shape}`).click();expect(await decode(page),shape).toBe(payload);}
 for(const frame of ['none','boutique','coffee']){await page.getByTestId(`frame-${frame}`).click();for(const size of ['512','1024','2048']){await page.locator('select').filter({has:page.locator('option[value="512"]')}).selectOption(size);expect(await decode(page),`${frame}/${size}`).toBe(payload);}}
});

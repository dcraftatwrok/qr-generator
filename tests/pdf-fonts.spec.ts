import { saveAndReopen } from "./helpers/studio";
import {test,expect} from '@playwright/test';
import {memberKind,memberContent,memberDesign} from './helpers/studio';

test('Thai fonts load on use, preview independently, persist and reset on both navigation paths',async({page},info)=>{
 const remote:string[]=[];
 page.on('request',r=>{if(r.resourceType()==='font'&&new URL(r.url()).hostname!=='127.0.0.1')remote.push(r.url());});
 await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:true}}));
 await page.route('**/api/library/folders',r=>r.fulfill({json:{folders:[],supportsSubfolders:false}}));
 await page.route('**/api/library/url-settings',r=>r.fulfill({json:{supportsCustomURL:false}}));
 await page.goto('/');await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await memberKind(page,'pdf');
 const loaded=()=>page.evaluate(()=>Array.from(document.fonts).filter(f=>f.status==='loaded').map(f=>f.family.replaceAll('"','').replaceAll("'",'')));
 await page.evaluate(()=>document.fonts.ready);
 for(const name of ['Sarabun','Prompt','Kanit','Anuphan Variable'])expect(await loaded()).not.toContain(name);
 await page.locator('.qr-settings-section').first().locator('summary').filter({hasText:'แบบอักษร'}).click();
 const heading=page.locator('#pdf-headingFont'),body=page.locator('#pdf-bodyFont'),preview=page.getByTestId('mobile-content-preview');
 await expect(heading.locator('option')).toHaveCount(9);
 await heading.selectOption('prompt');await page.evaluate(()=>document.fonts.ready);
 expect(await loaded()).toContain('Prompt');
 for(const name of ['Sarabun','Kanit','Anuphan Variable'])expect(await loaded()).not.toContain(name);
 await body.selectOption('sarabun');
 for(const [id,family] of [['sarabun','Sarabun'],['prompt','Prompt'],['kanit','Kanit'],['anuphan','Anuphan Variable']]){
  await heading.selectOption(id);await page.evaluate(()=>document.fonts.ready);
  expect(await loaded()).toContain(family);
  expect(await preview.locator('h2').evaluate(el=>getComputedStyle(el).fontFamily)).toContain(family);
  expect(await page.locator('#pdf-headingFont-sample').evaluate(el=>getComputedStyle(el).fontFamily)).toContain(family);
  // Check both Thai and Latin font files were actually loaded, rather than only CSS family names.
  const scripts=await page.evaluate(family=>Array.from(document.fonts).filter(f=>f.status==='loaded'&&f.family.includes(family)).map(f=>f.unicodeRange),family);
  expect(scripts.some(r=>r.toUpperCase().includes('E01'))).toBe(true);
  expect(scripts.some(r=>r.toUpperCase().includes('FF'))).toBe(true);
  await expect(body).toHaveValue('sarabun');
 }
 await heading.selectOption('kanit');
 for(let i=0;i<4;i++){
  await page.locator('.pdf-template-option').nth(i).click();
  expect(await preview.locator('h2').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Kanit');
  expect(await preview.locator('.pdf-page-description').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Sarabun');
 }
 for(const locale of ['th','en','zh-CN']){
  await page.locator('#language').selectOption(locale);
  for(const width of [320,375,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1050});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 }
 await page.locator('#language').selectOption('th');await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1050});
 await page.locator('.pdf-typography-group').first().scrollIntoViewIfNeeded();
 await page.locator('.pdf-typography-group').first().screenshot({path:`docs/screenshots/pdf-fonts-${info.project.name}.png`,animations:'disabled',scale:'css'});
 await page.locator('#pdf-source').selectOption('url');await page.locator('#pdf-url').fill('https://example.com/a.pdf');await page.locator('#pdf-title').fill('เอกสารของคุณ · Your document');
 let saved:any;await page.route('**/api/library',async r=>{saved=r.request().postDataJSON();await r.fulfill({status:201,json:{...saved,id:'font-test',version:1,config:{...saved.config,redirect:'http://127.0.0.1:3000/r/font-test'}}});});
 await memberDesign(page);await saveAndReopen(page);
 expect(saved.config.pdf.appearance).toEqual({headingFont:'kanit',bodyFont:'sarabun'});
 await memberContent(page);await expect(heading).toHaveValue('kanit');await expect(body).toHaveValue('sarabun');
 await page.getByRole('button',{name:'คืนค่าลักษณะตามเทมเพลต',exact:true}).click();await expect(heading).toHaveValue('');await expect(body).toHaveValue('');
 if(info.project.name==='mobile')await page.getByRole('button',{name:'เปิดเมนู',exact:true}).click();
 const menu=info.project.name==='mobile'?page.getByRole('dialog',{name:'เมนูหลัก',exact:true}):page.locator('.member-sidebar');
 await menu.getByRole('link',{name:'สร้าง QR ใหม่',exact:true}).click();await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await memberKind(page,'pdf');
 await page.locator('.qr-settings-section').first().locator('summary').filter({hasText:'แบบอักษร'}).click();await body.selectOption('anuphan');
 await page.evaluate(()=>document.fonts.ready);expect(await preview.locator('.pdf-page-description').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Anuphan Variable');
 expect(remote).toEqual([]);
});

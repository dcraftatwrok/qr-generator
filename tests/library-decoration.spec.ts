import {test,expect} from '@playwright/test';
import {libraryFixture} from './helpers/library-fixture';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {memberContent,memberDesign} from './helpers/studio';
test('saved logo and shape survive list download, edit, PATCH and list navigation',async({page},info)=>{
 test.setTimeout(120000);await libraryFixture(page);
 const image=await sharp({create:{width:96,height:96,channels:4,background:'#28a6ae'}}).png().toBuffer();
 const id='11111111-1111-4111-8111-111111111111';let record:any={id,name:'Menu logo',version:1,createdAt:'2026-11-28T00:00:00Z',updatedAt:'2026-11-28T00:00:00Z',note:'',tags:[],folderId:null,favorite:false,config:{kind:'url',values:{value:'https://example.com/menu'},color:'#172b36',shape:'heart',logo:{type:'upload',data:`data:image/png;base64,${image.toString('base64')}`},size:512,frame:'none',frameColor:'#164c42',brand:'',caption:''}};
 await page.route('**/api/qr/access',r=>r.fulfill({json:{allowed:true}}));await page.route('**/api/library/url-settings',r=>r.fulfill({json:{supportsCustomURL:false}}));
 await page.route('**/api/library**',async r=>{const url=new URL(r.request().url());if(url.pathname==='/api/library')return r.fulfill({json:{items:[record],total:1,folders:[]}});if(url.pathname===`/api/library/${id}`){if(r.request().method()==='PATCH')record={...record,...r.request().postDataJSON(),version:record.version+1};return r.fulfill({json:record});}return r.fallback();});
 await page.goto(`/my-qr?saved=${id}`);await expect(page.getByTestId('saved-qr-row')).toContainText('Menu logo');await expect(page.locator('.qr-list-thumbnail img')).toBeVisible();await expect.poll(()=>page.locator('.qr-list-thumbnail img').evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
 const download=async(format:'PNG'|'SVG')=>{await page.locator('.qr-row-actions > button').click();await page.getByRole('menuitem',{name:'ดาวน์โหลด',exact:true}).click();const wait=page.waitForEvent('download');await page.getByRole('dialog').getByRole('button',{name:new RegExp(format)}).click();const bytes=await readFile((await(await wait).path())!);const png=PNG.sync.read(format==='PNG'?bytes:await sharp(bytes).png().toBuffer());expect(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data).toBe(record.config.values.value);};
 await download('PNG');await download('SVG');
 await page.locator('.qr-list-name').click();await expect(page.getByTestId('shape-heart')).toHaveAttribute('aria-pressed','true');await expect(page.locator('.qr-logo-upload img')).toBeVisible();await page.getByTestId('shape-star').click();await page.getByTestId('logo-wifi').click();await memberContent(page);await page.locator('#payload').fill('https://example.com/new');await memberDesign(page);await page.getByTestId('studio-save').click();await expect(page).toHaveURL(new RegExp(`/my-qr\\?lang=th&saved=${id}`));expect(record.config.shape).toBe('star');expect(record.config.logo).toEqual({type:'preset',id:'wifi'});await download('PNG');
 await page.locator('.qr-list-name').click();await expect(page.getByTestId('shape-star')).toHaveAttribute('aria-pressed','true');await expect(page.getByTestId('logo-wifi')).toHaveAttribute('aria-pressed','true');await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(1);await page.evaluate(()=>document.fonts.ready);if(info.project.name==='desktop')await expect(page.locator('.member-shell > .shell-body')).toHaveCSS('margin-left','240px');await page.screenshot({path:`docs/screenshots/qr-member-design-${info.project.name}.png`,fullPage:true});
});

import {test,expect} from '@playwright/test';
import {libraryFixture} from './helpers/library-fixture';
import {libraryMessages} from '../src/i18n/library-messages';
const root={id:'11111111-1111-4111-8111-111111111111',name:'ร้านค้า',parentId:null};
const childId='22222222-2222-4222-8222-222222222222';
for(const hierarchy of [true,false])test(`library owns folder creation, preserves failures and hierarchy=${hierarchy}`,async({page},info)=>{
 await libraryFixture(page);const folders=[root];let fail=true;const requests:any[]=[];
 await page.route('**/api/library?*',r=>r.fulfill({json:{items:[],total:0,folders,supportsHierarchy:hierarchy}}));
 await page.route('**/api/library/folders',async r=>{if(r.request().method()==='GET')return r.fulfill({json:{folders,supportsHierarchy:hierarchy}});requests.push(r.request().postDataJSON());if(fail)return r.fulfill({status:503,json:{code:'unavailable'}});const folder={...r.request().postDataJSON(),id:childId};folders.push(folder);return r.fulfill({status:201,json:folder});});
 await page.goto('/my-qr');const opener=page.getByRole('button',{name:'สร้างโฟลเดอร์',exact:true});await expect(opener).toBeEnabled();await opener.click();const dialog=page.getByRole('dialog');await expect(dialog.getByRole('textbox')).toBeFocused();await dialog.getByRole('textbox').fill('เมนู 你好');
 if(hierarchy){await dialog.getByRole('switch').check();await dialog.getByRole('combobox').selectOption(root.id);}else await expect(dialog.getByRole('switch')).toBeDisabled();
 await dialog.getByRole('button',{name:'สร้าง',exact:true}).click();await expect(dialog.getByRole('alert')).toBeVisible();await expect(dialog.getByRole('textbox')).toHaveValue('เมนู 你好');fail=false;await dialog.getByRole('button',{name:'สร้าง',exact:true}).click();await expect(dialog).toHaveCount(0);expect(requests.at(-1)).toEqual({name:'เมนู 你好',parentId:hierarchy?root.id:null});await expect(page.locator('.folder-list')).toContainText('เมนู 你好');await expect(opener).toBeFocused();
 for(const locale of ['th','en','zh-CN'] as const){await page.locator('#language').selectOption(locale);const t=libraryMessages[locale];await page.getByRole('button',{name:t.newFolder,exact:true}).click();await dialog.getByRole('textbox').fill('ฤดูหนาว');for(const width of [320,390,768,1440,1920]){await page.setViewportSize({width,height:900});expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}await page.keyboard.press('Escape');}
 await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:900});await page.screenshot({path:`docs/screenshots/library-folders-${info.project.name}.png`});
});

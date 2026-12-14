import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { memberContent, memberDesign } from "./helpers/studio";
import { randomUUID, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { neon } from '@neondatabase/serverless';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { readFile } from 'node:fs/promises';

test.use({ trace:'off', screenshot:'off', video:'off' });
test('saved QR library persists, all actions work, and another account cannot access it',async({page,browser,request},info)=>{
  test.skip(process.env.QR_AUTH_LIVE_TEST!=='1','Creates synthetic accounts and cleans up');
  test.setTimeout(180000);
  if(!process.env.QR_AUTH_PROJECT_ID||!process.env.QR_AUTH_BRANCH)throw new Error('Cleanup context required');
  process.loadEnvFile('.env.local');
  const sql=neon(process.env.DATABASE_URL!);const users:string[]=[];
  const other=await browser.newContext({baseURL:'http://127.0.0.1:3000'});
  const origin={Origin:'http://127.0.0.1:3000'};
  async function signup(api:APIRequestContext){const r=await api.post('/api/auth/sign-up/email',{headers:origin,data:{email:`qr-library-${randomUUID()}@example.com`,password:randomBytes(16).toString('hex'),name:'Library test'}});expect(r.status()).toBe(200);const user=(await r.json()).user.id;users.push(user);return user;}
  const collection=page.locator('.library-collection');
  async function settled(){await expect(collection).toHaveAttribute('aria-busy','false');await expect(page.locator('.library-error')).toHaveCount(0);}
  async function actions(name:string){await settled();await page.getByRole('button',{name:`จัดการ QR: ${name}`,exact:true}).click();}
  async function fillAction(name:string,label:string,value:string){await actions(name);await page.getByRole('menuitem',{name:label,exact:true}).click();const dialog=page.getByRole('dialog');await dialog.locator('input,textarea').fill(value);const response=page.waitForResponse(r=>r.url().includes('/api/library/')&&r.request().method()==='PATCH');await dialog.getByRole('button',{name:'บันทึก',exact:true}).click();expect((await response).status()).toBe(200);await expect(dialog).toHaveCount(0);await settled();}
  try{
    await signup(page.request);await signup(other.request);
    await page.goto('/');await memberContent(page);await page.locator('#payload').fill('https://example.com/saved-menu');await page.locator('#qr-name').fill('เมนูร้านกาแฟ');await memberDesign(page);await page.locator('#qr-color').fill('#71354a');
    const saved=page.waitForResponse(r=>r.url().endsWith('/api/library')&&r.request().method()==='POST');await page.getByRole('button',{name:'บันทึก QR',exact:true}).click();const saveResponse=await saved;expect(saveResponse.status()).toBe(201);let item=await saveResponse.json();const id=item.id;
    await expect(page).toHaveURL(/\/my-qr\?/);await settled();await expect(page.locator('.qr-list-name')).toHaveText(['เมนูร้านกาแฟ']);await page.reload();await settled();await expect(page.locator('.qr-list-name')).toHaveText(['เมนูร้านกาแฟ']);
    expect((await request.get('/api/library')).status()).toBe(401);
    expect((await other.request.get('/api/library')).status()).toBe(200);expect((await (await other.request.get('/api/library')).json()).total).toBe(0);
    for(const method of ['get','patch','delete','post'] as const){const response=await other.request[method](`/api/library/${id}`,{headers:origin,...(method==='get'?{}:{data:method==='post'?{action:'duplicate',name:'Stolen'}:{version:item.version,name:'Stolen'}})});expect(response.status(),method).toBe(404);}
    for(const path of [`/my-qr/${id}/edit`,`/my-qr/${id}/print`])expect((await other.request.get(path)).status()).toBe(404);
    expect((await page.request.patch(`/api/library/${id}`,{headers:{Origin:'https://evil.example'},data:{version:1,name:'No'}})).status()).toBe(403);
    expect((await page.request.post('/api/library',{headers:origin,data:{name:'No',config:item.config,owner_id:users[1]}})).status()).toBe(400);
    expect((await page.request.post('/api/library',{headers:origin,data:{name:'No',config:{...item.config,color:'invalid'}}})).status()).toBe(400);
    expect((await page.request.post('/api/library',{headers:origin,data:{name:'x'.repeat(17000)}})).status()).toBe(413);
    await fillAction('เมนูร้านกาแฟ','หมายเหตุ','เมนูเช้า <script>window.__unsafe=true</script>');
    expect(await page.evaluate(()=>('__unsafe' in window))).toBe(false);
    expect((await page.request.patch(`/api/library/${id}`,{headers:origin,data:{version:1,name:'Stale'}})).status()).toBe(409);
    await fillAction('เมนูร้านกาแฟ','แท็ก','กาแฟ, หน้าร้าน');
    await page.getByRole('button',{name:'สร้างโฟลเดอร์',exact:true}).click();await page.getByRole('dialog').getByRole('textbox').fill('ร้านของฉัน');await page.getByRole('dialog').getByRole('button',{name:'สร้าง',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await settled();
    const folders=(await (await page.request.get('/api/library')).json()).folders;const folderId=folders[0].id;
    const otherItem=await (await other.request.post('/api/library',{headers:origin,data:{name:'Other account',config:item.config}})).json();expect((await other.request.patch(`/api/library/${otherItem.id}`,{headers:origin,data:{version:1,folderId}})).status()).toBe(404);
    await page.locator('.folder-list').getByRole('button',{name:'ทั้งหมด',exact:true}).click();await settled();
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'ย้ายไปโฟลเดอร์',exact:true}).click();await page.getByRole('dialog').getByRole('combobox').selectOption(folderId);await page.getByRole('dialog').getByRole('button',{name:'บันทึก',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await settled();
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'เพิ่มในรายการโปรด',exact:true}).click();await expect(page.locator('.qr-list-meta svg')).toHaveCount(1);
    await page.getByRole('button',{name:'รายการโปรด',exact:true}).click();await settled();await expect(page.locator('.qr-list-name')).toHaveText(['เมนูร้านกาแฟ']);await page.getByRole('button',{name:'ทั้งหมด',exact:true}).last().click();await settled();
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'ทำสำเนา',exact:true}).click();await expect(page.locator('.qr-list-name')).toHaveCount(2);await settled();
    await page.getByRole('textbox',{name:'ค้นหาชื่อ หมายเหตุ หรือแท็ก',exact:true}).fill('หน้าร้าน');await settled();await expect(page.locator('.qr-list-name')).toHaveCount(2);
    await page.getByRole('textbox',{name:'ค้นหาชื่อ หมายเหตุ หรือแท็ก',exact:true}).fill("' OR 1=1 --");await expect(page.locator('.qr-list-name')).toHaveCount(0);await page.getByRole('textbox',{name:'ค้นหาชื่อ หมายเหตุ หรือแท็ก',exact:true}).fill('');await expect(page.locator('.qr-list-name')).toHaveCount(2);
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'ดาวน์โหลด',exact:true}).click();const download=page.waitForEvent('download');await page.getByRole('dialog').getByRole('button',{name:'PNG',exact:true}).click();const file=await download;const png=PNG.sync.read(await readFile((await file.path())!));expect(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data).toBe('https://example.com/saved-menu');await expect(page.getByRole('dialog')).toHaveCount(0);
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'พิมพ์',exact:true}).click();await expect(page).toHaveURL(new RegExp(`/my-qr/${id}/print`));await expect(page.getByRole('button',{name:'พิมพ์',exact:true})).toBeEnabled();await page.evaluate(()=>{window.print=()=>{document.body.dataset.printed='yes';};});await page.getByRole('button',{name:'พิมพ์',exact:true}).click();await expect(page.locator('body')).toHaveAttribute('data-printed','yes');await page.emulateMedia({media:'print'});await expect(page.locator('.qr-print-controls')).toBeHidden();await page.emulateMedia({media:'screen'});await page.getByRole('link',{name:'กลับไปคิวอาร์โค้ดของฉัน',exact:true}).click();await settled();
    await actions('เมนูร้านกาแฟ');await page.getByRole('menuitem',{name:'เปลี่ยนประเภท QR',exact:true}).click();await expect(page.locator('#qr-types button[aria-pressed="true"]')).toBeFocused();await page.locator('#qr-types [data-kind="text"]').click();await memberContent(page);await page.locator('#payload').fill('รายการข้อความใหม่');await page.locator('#qr-name').fill('ข้อความใหม่');await memberDesign(page);const update=page.waitForResponse(r=>r.url().endsWith(`/api/library/${id}`)&&r.request().method()==='PATCH');await page.getByRole('button',{name:'บันทึกการแก้ไข',exact:true}).click();expect((await update).status()).toBe(200);await expect(page).toHaveURL(/\/my-qr\?/);await page.goto(`/my-qr/${id}/edit`);await page.reload();await expect(page.locator('#payload')).toHaveValue('รายการข้อความใหม่');await expect(page.locator('#qr-color')).toHaveValue('#71354a');await memberDesign(page);await page.goto('/my-qr');await settled();
    for(const locale of ['th','en','zh-CN']){await page.locator('#language').selectOption(locale);for(const width of [320,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${locale}/${width}`).toBe(true);}}
    await page.locator('#language').selectOption('th');await page.setViewportSize(info.project.name==='mobile'?{width:390,height:844}:{width:1440,height:1000});await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready;});await expect(page.locator('.qr-list-thumbnail img')).toHaveCount(2);await page.screenshot({path:`docs/screenshots/my-qr-${info.project.name}.png`,scale:'css',animations:'disabled'});
    await actions('ข้อความใหม่');await page.screenshot({path:`docs/screenshots/my-qr-actions-${info.project.name}.png`,scale:'css',animations:'disabled'});await page.keyboard.press('Escape');await expect(page.getByRole('menu')).toHaveCount(0);await expect(page.getByRole('button',{name:'จัดการ QR: ข้อความใหม่',exact:true})).toBeFocused();
    await actions('ข้อความใหม่');await page.getByRole('menuitem',{name:'ลบ',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'ยกเลิก',exact:true}).click();expect((await page.request.get(`/api/library/${id}`)).status()).toBe(200);
    await actions('ข้อความใหม่');await page.getByRole('menuitem',{name:'ลบ',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'ลบ',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('.qr-list-name')).toHaveCount(1);expect((await page.request.get(`/api/library/${id}`)).status()).toBe(404);
    const storage=await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));expect(storage).not.toContain('saved-menu');expect(storage).not.toContain('รายการข้อความใหม่');
  }finally{
    await other.close();
    for(const user of users){await sql`DELETE FROM saved_qr WHERE owner_id=${user}`;await sql`DELETE FROM qr_folders WHERE owner_id=${user}`;await promisify(execFile)('npx',['--yes','neon','neon-auth','user','delete',user,'--project-id',process.env.QR_AUTH_PROJECT_ID!,'--branch',process.env.QR_AUTH_BRANCH!],{timeout:30000});}
  }
});

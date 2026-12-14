import {test,expect} from '@playwright/test';
import {randomBytes,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {neon} from '@neondatabase/serverless';
import {PNG} from 'pngjs';import jsQR from 'jsqr';import {readFile} from 'node:fs/promises';
test.use({trace:'off',screenshot:'off',video:'off',actionTimeout:10000});
test('all properties persist and dynamic QR enforces password, dates, schedule, destinations and atomic scan limits',async({page,request},info)=>{
 test.skip(process.env.QR_AUTH_LIVE_TEST!=='1','Uses and cleans synthetic account');test.setTimeout(180000);
 if(!process.env.QR_AUTH_PROJECT_ID||!process.env.QR_AUTH_BRANCH)throw new Error('Cleanup context required');
 process.loadEnvFile('.env.local');const sql=neon(process.env.DATABASE_URL!);let user='';const headers={Origin:'http://127.0.0.1:3000'},password=randomBytes(12).toString('hex');
 try{
 const signup=await page.request.post('/api/auth/sign-up/email',{headers,data:{email:`qr-properties-${randomUUID()}@example.com`,password:randomBytes(16).toString('hex'),name:'Properties test'}});expect(signup.status()).toBe(200);user=(await signup.json()).user.id;
 const folder=await (await page.request.post('/api/library/folders',{headers,data:{name:'แคมเปญ'}})).json();
 await page.goto('/');await page.locator('[data-kind="url"]').click();await page.locator('#qr-name').fill('เว็บไซต์ของร้าน');await page.locator('#payload').fill('https://example.com/default');
 await expect(page.locator('.qr-settings-section')).toHaveCount(3);
 await page.getByRole('switch',{name:'เปิดใช้งานช่วงเวลา',exact:true}).check();
 await page.getByRole('combobox',{name:'เขตเวลา',exact:true}).selectOption('UTC');
 for(const checkbox of await page.locator('.qr-weekdays input').all())await checkbox.check();
 await page.getByLabel('เวลาเริ่ม',{exact:true}).fill('00:00');await page.getByLabel('เวลาสิ้นสุด',{exact:true}).fill('23:59');
 await page.getByRole('switch',{name:'รองรับหลายภาษา',exact:true}).check();await page.getByRole('button',{name:'เพิ่มปลายทาง',exact:true}).click();await page.getByLabel('ภาษา 1',{exact:true}).fill('en');await page.getByLabel('ภาษา 1 URL',{exact:true}).fill('https://example.com/en');
 await page.getByRole('switch',{name:'การสนับสนุนหลายประเทศ',exact:true}).check();await page.getByRole('button',{name:'เพิ่มปลายทาง',exact:true}).last().click();await page.getByLabel('ประเทศ 1',{exact:true}).fill('TH');await page.getByLabel('ประเทศ 1 URL',{exact:true}).fill('https://example.com/th');
 await page.locator('.qr-inline-parameters summary').click();await page.locator('.qr-inline-parameters').getByRole('button',{name:'เพิ่มพารามิเตอร์'}).click();await page.locator('.qr-inline-parameters input').nth(0).fill('utm_source');await page.locator('.qr-inline-parameters input').nth(1).fill('qr');
 async function row(title:string){const r=page.locator('.qr-settings-row').filter({has:page.locator('summary',{hasText:title})});await r.locator('summary').click();return r;}
 await row('กำหนดวันที่');await page.getByRole('switch',{name:'กำหนดวันเริ่มและสิ้นสุด',exact:true}).check();await page.getByLabel('เริ่มใช้งาน',{exact:true}).fill('2020-01-01T00:00');await page.getByLabel('สิ้นสุดการใช้งาน',{exact:true}).fill('2099-01-01T00:00');
 await row('ขีดจำกัดการสแกน');await page.getByRole('switch',{name:'จำกัดจำนวนการสแกน',exact:true}).check();await page.getByLabel('จำนวนสแกนสูงสุด',{exact:true}).fill('2');
 const domainRow=await row('โดเมน');await domainRow.getByRole('combobox').selectOption('127.0.0.1:3000');
 await row('รหัสผ่าน');await page.getByRole('switch',{name:'ป้องกันด้วยรหัสผ่าน',exact:true}).check();await page.getByLabel('ตั้งรหัสผ่าน',{exact:true}).fill(password);
 await page.getByTestId('studio-step-3').click();await expect(page.locator('.download-primary')).toHaveCount(0);await expect(page.getByTestId('qr-preview').locator('svg')).toHaveCount(0);
 const saving=page.waitForResponse(r=>r.url().endsWith('/api/library')&&r.request().method()==='POST');await page.getByTestId('studio-save').click();const response=await saving;expect(response.status()).toBe(201);let item=await response.json();const id=item.id,redirect=item.config.redirect;expect(redirect).toMatch(/^http:\/\/127.0.0.1:3000\/r\//);expect(JSON.stringify(item)).not.toContain(password);expect(JSON.stringify(item)).not.toContain('password_hash');expect(item.folderId).toBe(null);
 await expect(page).toHaveURL(/\/my-qr\?/);await page.locator('.qr-row-actions > button').first().click();await page.getByRole('menuitem',{name:'ดาวน์โหลด',exact:true}).click();const downloading=page.waitForEvent('download');await page.getByRole('dialog').getByRole('button',{name:/PNG/}).click();const png=PNG.sync.read(await readFile((await (await downloading).path())!));expect(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data).toBe(redirect);
 await page.goto(`/my-qr/${id}/edit`);await page.getByTestId('studio-step-2').click();await expect(page.getByRole('switch',{name:'รองรับหลายภาษา',exact:true})).toBeChecked();await expect(page.getByLabel('ภาษา 1 URL',{exact:true})).toHaveValue('https://example.com/en');
 expect((await request.get(redirect,{maxRedirects:0})).status()).toBe(200);
 expect((await request.post(redirect,{headers,form:{password:'bad-pass',country:'TH'},maxRedirects:0})).status()).toBe(403);
 const open=()=>request.post(redirect,{headers,form:{password,country:'TH'},maxRedirects:0});
 const first=await open();expect(first.status()).toBe(302);expect(first.headers().location).toBe('https://example.com/th?utm_source=qr');
 const parallel=await Promise.all([open(),open(),open()]);expect(parallel.filter(r=>r.status()===302)).toHaveLength(1);expect(parallel.filter(r=>r.status()===410)).toHaveLength(2);
 const [runtime]=await sql`SELECT scan_count,password_hash FROM qr_runtime WHERE qr_id=${id}`;expect(Number(runtime.scan_count)).toBe(2);expect(runtime.password_hash).not.toContain(password);expect(runtime.password_hash).toMatch(/^scrypt\$/);
 const copyResponse=await page.request.post(`/api/library/${id}`,{headers,data:{action:'duplicate',name:'Protected copy'}});expect(copyResponse.status()).toBe(201);const copy=await copyResponse.json();expect(copy.config.redirect).not.toBe(redirect);
 const copied=await request.post(copy.config.redirect,{headers,form:{password,country:'TH'},maxRedirects:0});expect(copied.status()).toBe(302);
 for(let i=0;i<9;i++)expect((await request.post(copy.config.redirect,{headers,form:{password:'wrong-password',country:'TH'},maxRedirects:0})).status()).toBe(403);
 expect((await request.post(copy.config.redirect,{headers,form:{password:'wrong-password',country:'TH'},maxRedirects:0})).status()).toBe(429);

 async function patch(config:typeof item.config){const r=await page.request.patch(`/api/library/${id}`,{headers,data:{version:item.version,config}});expect(r.status()).toBe(200);item=await r.json();expect(item.config.redirect).toBe(redirect);}
 await patch({...item.config,values:{value:'https://example.com/updated'},properties:{...item.config.properties,countries:{enabled:false,rules:[]},languages:{enabled:false,rules:[]},scanLimit:{enabled:false,max:2},passwordEnabled:false}});
 const updated=await request.get(redirect,{maxRedirects:0});expect(updated.status()).toBe(302);expect(updated.headers().location).toBe('https://example.com/updated?utm_source=qr');
 await patch({...item.config,properties:{...item.config.properties,languages:{enabled:true,rules:[{code:'en',url:'https://example.com/english'}]}}});expect((await request.get(redirect,{headers:{'Accept-Language':'en-US,en;q=0.9'},maxRedirects:0})).headers().location).toBe('https://example.com/english?utm_source=qr');
 await patch({...item.config,properties:{...item.config.properties,validity:{enabled:true,startsAt:'2020-01-01T00:00',endsAt:'2021-01-01T00:00'}}});expect((await request.get(redirect,{maxRedirects:0})).status()).toBe(410);
 await patch({...item.config,properties:{...item.config.properties,validity:{enabled:false,startsAt:'',endsAt:''},schedule:{enabled:true,timeZone:'UTC',days:[(new Date().getUTCDay()+1)%7],from:'00:00',until:'23:59'}}});expect((await request.get(redirect,{maxRedirects:0})).status()).toBe(410);
 expect((await page.request.patch(`/api/library/${id}`,{headers,data:{version:item.version,config:{...item.config,properties:{...item.config.properties,domain:'evil.example'}}}})).status()).toBe(400);
 expect((await request.head(redirect)).status()).toBe(405);
 await page.goto(`/my-qr/${id}/edit`);await page.getByTestId('studio-step-2').click();await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready;});await page.screenshot({path:`docs/screenshots/qr-properties-${info.project.name}.png`,scale:'css',animations:'disabled',fullPage:true});
 await page.request.delete(`/api/library/${id}`,{headers,data:{version:item.version}});expect((await request.get(redirect,{maxRedirects:0})).status()).toBe(404);
 }finally{if(user){await sql`DELETE FROM saved_qr WHERE owner_id=${user}`;await sql`DELETE FROM qr_folders WHERE owner_id=${user}`;await promisify(execFile)('npx',['--yes','neon','neon-auth','user','delete',user,'--project-id',process.env.QR_AUTH_PROJECT_ID!,'--branch',process.env.QR_AUTH_BRANCH!],{timeout:30000});}}
});

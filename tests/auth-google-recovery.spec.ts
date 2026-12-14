import { test, expect } from '@playwright/test';
import { libraryFixture } from './helpers/library-fixture';
import { authMessages } from '../src/i18n/auth-messages';

test('OAuth failure is visible on the real login route, localized and preserves the selected type',async({page},info)=>{
 await page.goto('/login?lang=th&type=wifi&error=account_not_linked');
 await expect(page.locator('.auth-error[role=alert]')).toContainText(authMessages.th.errors.accountNotLinked);
 for(const lang of ['th','en','zh-CN'] as const){
  await page.locator('#language').selectOption(lang);await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages[lang].errors.accountNotLinked);
  for(const width of [320,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 }
 await page.locator('#language').selectOption('th');await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1000});await page.screenshot({path:`docs/screenshots/google-login-error-${info.project.name}.png`,animations:'disabled',scale:'css'});
 let body:any;
 await page.route('**/api/auth/sign-in/social',async r=>{body=r.request().postDataJSON();return r.fulfill({status:400,json:{code:'ACCOUNT_NOT_LINKED'}});});
 await page.getByRole('button',{name:'เข้าสู่ระบบด้วย Google',exact:true}).click();
 expect(body.callbackURL).toBe(`${new URL(page.url()).origin}/?type=wifi&lang=th&resume=1`);expect(body.errorCallbackURL).toBe(`${new URL(page.url()).origin}/login?lang=th&type=wifi`);
 await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages.th.errors.accountNotLinked);
 await page.goto('/register?error=account_not_linked');await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages.th.errors.accountNotLinked);
 // Client navigation from register to login still works after an error.
 await page.evaluate(()=>Object.assign(window,{__authNavigation:true}));await page.getByRole('link',{name:'เข้าสู่ระบบ',exact:true}).click();await expect(page).toHaveURL(/\/login\?lang=th$/);expect(await page.evaluate(()=>'__authNavigation' in window)).toBe(true);
 await page.goto('/login?error=%3Cscript%3Eprivate-details%3C%2Fscript%3E');await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages.th.errors.unavailable);await expect(page.locator('body')).not.toContainText('private-details');
});

test('account connection is explicit, displays failures, and only shows connected state from account status',async({page},info)=>{
 await libraryFixture(page,true); // Actual account presentation; routing/session props are fixtures.
 let requests=0;let body:any;
 await page.route('**/api/auth/link-social',async r=>{requests++;body=r.request().postDataJSON();return r.fulfill({status:401,json:{code:'UNAUTHORIZED'}});});
 await page.goto('/account');expect(requests).toBe(0);
 await page.getByRole('button',{name:'เชื่อมบัญชี Google',exact:true}).click();expect(requests).toBe(1);
 expect(body).toEqual({provider:'google',callbackURL:`${new URL(page.url()).origin}/account?lang=th`,errorCallbackURL:`${new URL(page.url()).origin}/account?lang=th`});
 await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages.th.errors.sessionExpired);
 await expect(page.getByRole('button',{name:'เชื่อมบัญชี Google',exact:true})).toBeEnabled();
 await page.goto('/account?error=email_does_not_match');await expect(page.locator('.auth-error[role=alert]')).toHaveText(authMessages.th.errors.linkFailed);
 for(const lang of ['th','en','zh-CN'] as const){await page.locator('#language').selectOption(lang);await expect(page.getByRole('button',{name:authMessages[lang].googleLink,exact:true})).toBeVisible();for(const width of [320,390,768,1024,1440,1920]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}}
 await page.locator('#language').selectOption('th');await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1000});await page.screenshot({path:`docs/screenshots/google-account-link-${info.project.name}.png`,animations:'disabled',scale:'css'});
 await page.goto('/account?linked=1');await expect(page.getByText(authMessages.th.googleLinked,{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'เชื่อมบัญชี Google',exact:true})).toHaveCount(0);
 await page.goto('/account?linked=unknown');await expect(page.getByRole('status')).toHaveText(authMessages.th.errors.unavailable);await expect(page.getByRole('button',{name:'เชื่อมบัญชี Google',exact:true})).toHaveCount(0);
});

test('the real auth proxy refuses Google linking and account enumeration without a session',async({request})=>{
 const accounts=await request.get('/api/auth/list-accounts');expect(accounts.status()).toBe(401);
 const linking=await request.post('/api/auth/link-social',{headers:{Origin:'http://127.0.0.1:3000'},data:{provider:'google',callbackURL:'http://127.0.0.1:3000/account'}});expect(linking.status()).toBe(401);
});

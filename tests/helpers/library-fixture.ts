import type {Page} from '@playwright/test';
import {build} from 'vite';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
let output:Promise<string>|undefined;
// Real presentation components; only Next routing and API responses are fixtures.
// Served by Playwright outside the application; never adds an auth bypass route.
export async function libraryFixture(page:Page, includeAccount=false){
 output??=(async()=>{const dir=await mkdtemp(join(tmpdir(),'qr-library-ui-'));await build({configFile:false,root:process.cwd(),logLevel:'error',resolve:{alias:{'@':resolve('src'),'next/link':resolve('tests/fixtures/next-link.tsx'),'next/image':resolve('tests/fixtures/next-image.tsx'),'next/navigation':resolve('tests/fixtures/next-navigation.ts')}},define:{'process.env.NODE_ENV':'"test"'},build:{outDir:dir,emptyOutDir:false,rollupOptions:{input:resolve('tests/fixtures/library.html')}},oxc:{jsx:{runtime:'automatic'}}});return dir;})();
 const dir=await output;
 if(includeAccount)await page.route(/\/account(?:\?.*)?$/,async r=>{if(r.request().url().includes('/api/'))return r.fallback();await r.fulfill({body:await readFile(join(dir,'tests/fixtures/library.html')),contentType:'text/html'});});
 await page.route('**/assets/**',async r=>{const path=new URL(r.request().url()).pathname;const ext=extname(path);await r.fulfill({body:await readFile(join(dir,path)),contentType:ext==='.js'?'text/javascript':ext==='.css'?'text/css':'font/woff2'});});
 await page.route(/\/my-qr(?:\/[^?]*)?(?:\?.*)?$/,async r=>{if(r.request().url().includes('/api/'))return r.fallback();await r.fulfill({body:await readFile(join(dir,'tests/fixtures/library.html')),contentType:'text/html'});});
}

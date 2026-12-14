import { afterEach, expect, it, vi } from 'vitest';
import { browserAuth } from './client';
afterEach(()=>vi.unstubAllGlobals());
it('links only through the authenticated same-origin endpoint and handles failures before redirecting',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({url:'https://accounts.example.test/authorize'})));
 const assign=vi.fn();vi.stubGlobal('fetch',fetch);vi.stubGlobal('window',{location:{assign}});
 const callback='http://127.0.0.1:3000/account?lang=th';
 expect(await browserAuth.linkGoogle(callback)).toEqual({error:null});
 expect(fetch).toHaveBeenCalledWith('/api/auth/link-social',expect.objectContaining({method:'POST',credentials:'same-origin',cache:'no-store',body:JSON.stringify({provider:'google',callbackURL:callback,errorCallbackURL:callback})}));
 expect(assign).toHaveBeenCalledOnce();
 assign.mockClear();fetch.mockResolvedValue(new Response(JSON.stringify({code:'UNAUTHORIZED'}),{status:401}));
 expect(await browserAuth.linkGoogle(callback)).toEqual({error:'sessionExpired'});expect(assign).not.toHaveBeenCalled();
 fetch.mockResolvedValue(new Response(JSON.stringify({url:'javascript:alert(1)'})));
 expect(await browserAuth.linkGoogle(callback)).toEqual({error:'unavailable'});expect(assign).not.toHaveBeenCalled();
});
it('preserves the intended QR destination and provides an explicit OAuth error destination',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({code:'ACCOUNT_NOT_LINKED'}),{status:400}));vi.stubGlobal('fetch',fetch);
 expect(await browserAuth.signInWithGoogle('http://127.0.0.1:3000/?type=wifi&lang=th&resume=1','http://127.0.0.1:3000/login?lang=th&type=wifi')).toEqual({error:'accountNotLinked'});
 const body=JSON.parse(fetch.mock.calls[0][1].body);expect(body.errorCallbackURL).toBe('http://127.0.0.1:3000/login?lang=th&type=wifi');expect(body.callbackURL).toContain('resume=1');
});

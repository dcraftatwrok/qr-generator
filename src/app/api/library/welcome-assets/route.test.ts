import {beforeEach,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({session:vi.fn(),put:vi.fn(),normalize:vi.fn(),read:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/infrastructure/auth/server',()=>({getCurrentSession: m.session, auth:{getSession:m.session}}));
vi.mock('@/infrastructure/welcome/storage',()=>({normalizeWelcomeImage:m.normalize,localWelcomeStorage:{put:m.put,read:m.read}}));
import {POST} from './route';
import {GET} from './[id]/route';
const request=(headers:Record<string,string>={},body='bytes')=>new Request('http://localhost/api/library/welcome-assets',{method:'POST',headers:{host:'localhost',origin:'http://localhost','content-type':'application/octet-stream','x-file-name':'welcome.png',...headers},body});
beforeEach(()=>{vi.clearAllMocks();m.session.mockResolvedValue({data:{user:{id:'alice'}}});m.normalize.mockResolvedValue(new Uint8Array([1,2,3]));m.put.mockResolvedValue({id:'image',name:'welcome.png',size:3});});
it('normalizes uploads under the session owner and keeps previews private',async()=>{
 const response=await POST(request());expect(response.status).toBe(201);expect(m.put).toHaveBeenCalledWith('alice','welcome.png',new Uint8Array([1,2,3]));
 m.read.mockResolvedValue({bytes:new Uint8Array([1,2,3])});
 const preview=await GET(new Request('http://localhost/api/library/welcome-assets/image'),{params:Promise.resolve({id:'image'})});
 expect(m.read).toHaveBeenCalledWith('alice','image');expect(preview.headers.get('content-type')).toBe('image/webp');expect(preview.headers.get('cache-control')).toContain('no-store');
 m.read.mockResolvedValue(null);expect((await GET(new Request('http://localhost/api/library/welcome-assets/other'),{params:Promise.resolve({id:'other'})})).status).toBe(404);
});
it('rejects anonymous, cross-site, wrong MIME, name traversal and excessive streams',async()=>{
 for(const [headers,status] of [[{origin:'https://evil.test'},403],[{'content-type':'image/svg+xml'},400],[{'x-file-name':'..%2Fsecret.png'},400],[{'x-file-name':'a.svg'},400]] as const)expect((await POST(request(headers))).status).toBe(status);
 expect((await POST(request({},'x'.repeat(5*1024*1024+1)))).status).toBe(413);
 m.session.mockResolvedValue({data:null});expect((await POST(request())).status).toBe(401);
 expect((await GET(new Request('http://localhost/api/library/welcome-assets/image'),{params:Promise.resolve({id:'image'})})).status).toBe(401);
 expect(m.normalize).not.toHaveBeenCalled();expect(m.put).not.toHaveBeenCalled();expect(m.read).not.toHaveBeenCalled();
});

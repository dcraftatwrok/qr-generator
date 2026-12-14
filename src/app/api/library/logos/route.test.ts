import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({session:vi.fn(),list:vi.fn(),save:vi.fn(),remove:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/infrastructure/auth/server',()=>({getCurrentSession: m.session, auth:{getSession:m.session}}));
vi.mock('@/infrastructure/library/logo-storage',()=>({logoLibrary:{list:m.list,save:m.save,remove:m.remove}}));
import {GET,POST} from './route';
import {DELETE} from './[id]/route';
import {LibraryError} from '@/domain/qr-library';
const id='11111111-1111-4111-8111-111111111111';
const req=(method='POST',body='{}',headers:Record<string,string>={})=>new Request('http://localhost/api/library/logos',{method,headers:{host:'localhost',origin:'http://localhost','content-type':'application/json',...headers},...(method!=='GET'?{body}:{})});
beforeEach(()=>{vi.resetAllMocks();m.session.mockResolvedValue({data:{user:{id:'alice'}}});m.list.mockResolvedValue([]);m.save.mockResolvedValue({id});});
it('uses session owner only and keeps responses private',async()=>{
 const response=await POST(req('POST',JSON.stringify({name:'Logo',logo:{type:'upload'},owner:'bob'})));expect(response.status).toBe(201);expect(m.save).toHaveBeenCalledWith('alice',expect.objectContaining({name:'Logo'}));expect(response.headers.get('cache-control')).toBe('private, no-store');
 expect((await GET(req('GET'))).status).toBe(200);expect(m.list).toHaveBeenCalledWith('alice');
 expect((await DELETE(req('DELETE'),{params:Promise.resolve({id})})).status).toBe(200);expect(m.remove).toHaveBeenCalledWith('alice',id);
 m.remove.mockRejectedValue(new LibraryError('missing'));expect((await DELETE(req('DELETE'),{params:Promise.resolve({id})})).status).toBe(404);
});
it('rejects CSRF, anonymous access, invalid content and excessive bodies before storage',async()=>{
 expect((await POST(req('POST','{}',{origin:'https://evil.test'}))).status).toBe(403);
 expect((await DELETE(req('DELETE','{}',{'sec-fetch-site':'cross-site'}),{params:Promise.resolve({id})})).status).toBe(403);
 expect((await POST(req('POST','{}',{'content-type':'text/plain'}))).status).toBe(400);
 expect((await POST(req('POST','[]'))).status).toBe(400);expect((await POST(req('POST','x'.repeat(65537)))).status).toBe(413);
 m.session.mockResolvedValue({data:null});expect((await GET(req('GET'))).status).toBe(401);expect((await POST(req())).status).toBe(401);expect((await DELETE(req('DELETE'),{params:Promise.resolve({id})})).status).toBe(401);
 expect(m.list).not.toHaveBeenCalled();expect(m.save).not.toHaveBeenCalled();expect(m.remove).not.toHaveBeenCalled();
});

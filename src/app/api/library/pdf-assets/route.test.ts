import {beforeEach,expect,it,vi} from "vitest";
const m=vi.hoisted(()=>({session:vi.fn(),put:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/infrastructure/auth/server",()=>({getCurrentSession: m.session, auth:{getSession:m.session}}));
vi.mock("@/infrastructure/pdf/local-storage",()=>({localPDFStorage:{put:m.put}}));
import {POST} from "./route";
const request=(extra:Record<string,string>={},body="%PDF-1.7\n%%EOF")=>new Request("http://localhost:3000/api/library/pdf-assets",{method:"POST",headers:{host:"127.0.0.1:3000",origin:"http://127.0.0.1:3000","content-type":"application/pdf","x-file-name":"catalog.pdf",...extra},body});
beforeEach(()=>{vi.clearAllMocks();m.session.mockResolvedValue({data:{user:{id:"owner"}}});m.put.mockResolvedValue({id:"file",name:"catalog.pdf",size:20});});
it("uses authenticated ownership and returns private metadata only",async()=>{
 const r=await POST(request());expect(r.status).toBe(201);expect(r.headers.get("cache-control")).toContain("no-store");expect(m.put.mock.calls[0][0]).toBe("owner");expect(await r.json()).toEqual({id:"file",name:"catalog.pdf",size:20});
});
it("rejects anonymous, cross-origin, wrong MIME, oversized and malformed-name uploads before storage",async()=>{
 expect((await POST(request({origin:"https://evil.test"}))).status).toBe(403);
 expect((await POST(request({"content-type":"text/html"}))).status).toBe(400);
 expect((await POST(request({"x-file-name":"%bad"}))).status).toBe(400);
 expect((await POST(request({},"x".repeat(10*1024*1024+1)))).status).toBe(413);
 m.session.mockResolvedValue({data:null});expect((await POST(request())).status).toBe(401);expect(m.put).not.toHaveBeenCalled();
});

import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ get: vi.fn(), reserve: vi.fn(), attempt: vi.fn(), verify: vi.fn(), grant:vi.fn(), issue:vi.fn(), file:vi.fn(), welcome:vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/infrastructure/library/redirect-repository", () => ({ redirectRepository: { get: mocks.get, reserveScan: mocks.reserve, allowPasswordAttempt: mocks.attempt } }));
vi.mock("@/infrastructure/library/password", () => ({ verifyQRPassword: mocks.verify }));
vi.mock("@/infrastructure/pdf/grants",()=>({verifyPDFGrant:mocks.grant,issuePDFGrant:mocks.issue}));
vi.mock("@/infrastructure/pdf/local-storage",()=>({localPDFStorage:{read:mocks.file}}));
vi.mock("@/infrastructure/welcome/storage",()=>({localWelcomeStorage:{read:mocks.welcome}}));
import { defaultPDFPage } from "@/domain/pdf-page";
import { GET, POST } from "./route";
import { defaultQRProperties } from "@/domain/qr-properties";
const properties = defaultQRProperties();
const qr = { id: "saved", version: 2, name: "Menu", passwordHash: "hash", config: { values: { value: "https://example.com/menu" }, properties } };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
beforeEach(() => { vi.clearAllMocks(); mocks.get.mockResolvedValue(qr); mocks.reserve.mockResolvedValue(true); mocks.attempt.mockResolvedValue(true); mocks.verify.mockResolvedValue(false); });
it("resolves custom and existing UUID links through the same controls and atomic scan reservation", async () => {
  for (const id of ["shop-menu", "11111111-1111-1111-1111-111111111111"]) {
    const response = await GET(new Request(`http://localhost/r/${id}?url=https://evil.test`), ctx(id));
    expect(response.status).toBe(302); expect(response.headers.get("location")).toBe("https://example.com/menu");
    expect(mocks.reserve).toHaveBeenCalledWith(id, 2, null);
    expect(response.headers.get("cache-control")).toContain("no-store");
  }
  mocks.get.mockClear(); expect((await GET(new Request("http://localhost/r/bad"), ctx("../bad"))).status).toBe(404);
  expect(mocks.get).not.toHaveBeenCalled();
});
it("keeps custom URLs behind password and scan limits", async () => {
  mocks.get.mockResolvedValue({ ...qr, config: { ...qr.config, properties: { ...properties, passwordEnabled: true } } });
  const form = await GET(new Request("http://localhost/r/shop-menu"), ctx("shop-menu"));
  expect(await form.text()).toContain('action="/r/shop-menu"'); expect(mocks.reserve).not.toHaveBeenCalled();
  const post = () => new Request("http://localhost/r/shop-menu", { method: "POST", headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" }, body: "password=incorrect" });
  expect((await POST(post(), ctx("shop-menu"))).status).toBe(403); expect(mocks.reserve).not.toHaveBeenCalled();
  mocks.verify.mockResolvedValue(true); mocks.reserve.mockResolvedValue(false);
  expect((await POST(post(), ctx("shop-menu"))).status).toBe(410);
});

it("requires password and scan reservation before issuing a PDF page grant",async()=>{
 const pdf={...defaultPDFPage("https://example.com/a.pdf"),title:"Catalog"};
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf,properties:{...properties,passwordEnabled:true}}});
 mocks.issue.mockResolvedValue("page-token");
 expect((await GET(new Request("http://localhost/r/catalog"),ctx("catalog"))).status).toBe(200);
 expect(mocks.issue).not.toHaveBeenCalled();
 const post=()=>new Request("http://localhost/r/catalog",{method:"POST",headers:{host:"localhost",origin:"http://localhost","content-type":"application/x-www-form-urlencoded"},body:"password=correct-password"});
 expect((await POST(post(),ctx("catalog"))).status).toBe(403);expect(mocks.issue).not.toHaveBeenCalled();
 mocks.verify.mockResolvedValue(true);
 const response=await POST(post(),ctx("catalog"));expect(response.status).toBe(303);expect(response.headers.get("location")).toBe("/p/catalog?grant=page-token&lang=th");
 expect(mocks.reserve).toHaveBeenCalledWith("catalog",2,null);expect(mocks.issue).toHaveBeenCalledWith({publicId:"catalog",version:2,fileId:"page"});
});
it("serves owned uploaded bytes only with the file grant and current schedule without a second scan",async()=>{
 const fileId="11111111-1111-4111-8111-111111111111",bytes=Buffer.from("%PDF-1.7\n%%EOF");
 const pdf={...defaultPDFPage(),title:"Catalog",source:{type:"upload",fileId,name:"catalog.pdf",size:bytes.length}};
 mocks.get.mockResolvedValue({...qr,ownerId:"alice",config:{...qr.config,pdf}});
 const request=()=>new Request("http://localhost/r/catalog?download=1&grant=file-token");
 mocks.grant.mockResolvedValue(false);expect((await GET(request(),ctx("catalog"))).status).toBe(403);expect(mocks.file).not.toHaveBeenCalled();
 mocks.grant.mockResolvedValue(true);mocks.file.mockResolvedValue({bytes,asset:{name:"catalog.pdf"}});
 const response=await GET(request(),ctx("catalog"));expect(response.status).toBe(200);
 expect(response.headers.get("content-disposition")).toContain("attachment;");expect(response.headers.get("x-content-type-options")).toBe("nosniff");
 expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);expect(mocks.file).toHaveBeenCalledWith("alice",fileId);
 expect(mocks.reserve).not.toHaveBeenCalled();
 mocks.get.mockResolvedValue({...qr,ownerId:"alice",config:{...qr.config,pdf,properties:{...properties,validity:{enabled:true,startsAt:"2099-01-01T00:00",endsAt:""}}}});
 expect((await GET(request(),ctx("catalog"))).status).toBe(410);
});

it("serves welcome images only with purpose-bound version grants and active QR settings",async()=>{
 const image={id:"11111111-1111-4111-8111-111111111111",name:"welcome.png",size:3};
 const pdf={...defaultPDFPage("https://example.com/a.pdf"),title:"A",welcome:{enabled:true,seconds:2.5,image}};
 mocks.get.mockResolvedValue({...qr,ownerId:"alice",config:{...qr.config,pdf}});
 const request=()=>new Request("http://localhost/r/catalog?welcome=1&grant=welcome-token");
 mocks.grant.mockResolvedValue(false);expect((await GET(request(),ctx("catalog"))).status).toBe(403);expect(mocks.welcome).not.toHaveBeenCalled();
 mocks.grant.mockResolvedValue(true);mocks.welcome.mockResolvedValue({bytes:new Uint8Array([1,2,3])});
 const response=await GET(request(),ctx("catalog"));expect(response.headers.get("content-type")).toBe("image/webp");
 expect(mocks.grant).toHaveBeenCalledWith("welcome-token",{publicId:"catalog",version:2,fileId:`welcome:${image.id}`});expect(mocks.welcome).toHaveBeenCalledWith("alice",image.id);expect(mocks.reserve).not.toHaveBeenCalled();
 mocks.get.mockResolvedValue({...qr,ownerId:"alice",config:{...qr.config,pdf:{...pdf,welcome:{...pdf.welcome,enabled:false}}}});
 expect((await GET(request(),ctx("catalog"))).status).toBe(403);
});
it('requires a distinct current cover grant before reading an owner image',async()=>{
 const cover={id:'11111111-1111-4111-8111-111111111111',name:'cover.png',size:3};
 const pdf={...defaultPDFPage('https://example.com/a.pdf'),title:'A',cover};
 mocks.get.mockResolvedValue({...qr,ownerId:'alice',config:{...qr.config,pdf}});
 const request=()=>new Request('http://localhost/r/catalog?cover=1&grant=cover-token');
 mocks.grant.mockResolvedValue(false);expect((await GET(request(),ctx('catalog'))).status).toBe(403);expect(mocks.welcome).not.toHaveBeenCalled();
 mocks.grant.mockResolvedValue(true);mocks.welcome.mockResolvedValue({bytes:new Uint8Array([1,2,3])});
 const response=await GET(request(),ctx('catalog'));expect(response.headers.get('content-type')).toBe('image/webp');expect(response.headers.get('cache-control')).toContain('no-store');
 expect(mocks.grant).toHaveBeenCalledWith('cover-token',{publicId:'catalog',version:2,fileId:`cover:${cover.id}`});expect(mocks.welcome).toHaveBeenCalledWith('alice',cover.id);expect(mocks.reserve).not.toHaveBeenCalled();
 mocks.get.mockResolvedValue({...qr,ownerId:'alice',config:{...qr.config,pdf:{...pdf,cover:undefined}}});expect((await GET(request(),ctx('catalog'))).status).toBe(403);
});

it('binds collection downloads and covers to the visible document, version and asset without another scan',async()=>{
 const one='11111111-1111-4111-8111-111111111111',two='22222222-2222-4222-8222-222222222222',fileId='33333333-3333-4333-8333-333333333333';
 const {source,...base}=defaultPDFPage();const cover={id:fileId,name:'cover.webp',size:12};
 const documents=[one,two].map(id=>({id,enabled:true,title:id,description:'',button:'',source:{type:'upload',fileId,name:'catalog.pdf',size:12},cover}));
 const pdf={...base,title:'Collection',schemaVersion:2,startView:'list',documents};
 mocks.get.mockResolvedValue({...qr,ownerId:'alice',config:{...qr.config,pdf}});mocks.grant.mockImplementation(async(_token,expected)=>expected.fileId===`document:${one}:file:${fileId}`||expected.fileId===`document:${one}:cover:${fileId}`);
 mocks.file.mockResolvedValue({bytes:Buffer.from('%PDF'),asset:{name:'catalog.pdf'}});mocks.welcome.mockResolvedValue({bytes:Buffer.from('image')});
 const download=(doc:string)=>GET(new Request(`http://localhost/r/catalog?download=1&doc=${doc}&grant=token`),ctx('catalog'));
 expect((await download(one)).status).toBe(200);expect(mocks.file).toHaveBeenCalledWith('alice',fileId);
 expect((await download(two)).status).toBe(403);expect((await download('other')).status).toBe(403);
 expect((await GET(new Request(`http://localhost/r/catalog?cover=1&doc=${one}&grant=token`),ctx('catalog'))).status).toBe(200);
 mocks.get.mockResolvedValue({...qr,ownerId:'alice',config:{...qr.config,pdf:{...pdf,documents:documents.map(d=>({...d,enabled:d.id!==one}))}}});expect((await download(one)).status).toBe(403);
 expect((await GET(new Request(`http://localhost/r/catalog?cover=1&doc=${one}&grant=token`),ctx('catalog'))).status).toBe(403);
 expect(mocks.reserve).not.toHaveBeenCalled();
});

it('preserves a document deep link through the password form without bypassing entry guards',async()=>{
 const id='11111111-1111-4111-8111-111111111111';
 const {source,...base}=defaultPDFPage('https://example.com/guide.pdf');
 const pdf={...base,title:'Collection',schemaVersion:2,startView:'list',documents:[{id,enabled:true,title:'Guide',description:'',button:'',source}]};
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf,properties:{...properties,passwordEnabled:true}}});mocks.issue.mockResolvedValue('page-token');
 const form=await GET(new Request(`http://localhost/r/catalog?doc=${id}`),ctx('catalog'));
 expect(await form.text()).toContain(`name="doc" value="${id}"`);expect(mocks.reserve).not.toHaveBeenCalled();
 const post=()=>new Request('http://localhost/r/catalog',{method:'POST',headers:{host:'localhost',origin:'http://localhost','content-type':'application/x-www-form-urlencoded'},body:`password=correct-password&doc=${id}`});
 const denied=await POST(post(),ctx('catalog'));expect(denied.status).toBe(403);expect(await denied.text()).toContain(`?doc=${id}`);expect(mocks.issue).not.toHaveBeenCalled();
 mocks.verify.mockResolvedValue(true);const response=await POST(post(),ctx('catalog'));expect(response.headers.get('location')).toBe(`/p/catalog?grant=page-token&lang=th&doc=${id}`);expect(mocks.reserve).toHaveBeenCalledWith('catalog',2,null);
});

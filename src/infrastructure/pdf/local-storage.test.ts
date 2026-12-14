import {expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {mkdtemp,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createLocalPDFStorage} from "./local-storage";
import {assertPDFSourceOwned} from "@/application/pdf-storage";
import {defaultPDFPage} from "@/domain/pdf-page";
import {checkPDFGrant,createPDFGrant} from "./grants";
it("stores bytes privately, enforces ownership and rejects filename traversal and invalid files",async()=>{
 const root=await mkdtemp(join(tmpdir(),"qr-pdf-test-"));
 try{
  const storage=createLocalPDFStorage(root),bytes=new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF");
  const asset=await storage.put("alice","เมนู.pdf",bytes);
  expect((await storage.read("alice",asset.id))?.bytes).toEqual(Buffer.from(bytes));
  expect(await storage.read("bob",asset.id)).toBeNull();expect(await storage.read("alice","../secret")).toBeNull();
  const pdf={...defaultPDFPage(),title:"Menu",source:{type:"upload" as const,fileId:asset.id,name:asset.name,size:asset.size}};
  await expect(assertPDFSourceOwned(storage,"alice",pdf)).resolves.toBeUndefined();
  await expect(assertPDFSourceOwned(storage,"bob",pdf)).rejects.toMatchObject({code:"invalid"});
  await expect(assertPDFSourceOwned(storage,"alice",{...pdf,source:{...pdf.source,size:1000}})).rejects.toMatchObject({code:"invalid"});
  for(const name of ["../bad.pdf","a\nb.pdf","a\\b.pdf","file.txt"])await expect(storage.put("alice",name,bytes)).rejects.toMatchObject({code:"invalid"});
  await expect(storage.put("alice","bad.pdf",new TextEncoder().encode("<script>x</script>"))).rejects.toMatchObject({code:"invalid"});
  expect(await readdir(root)).toHaveLength(1);
 }finally{await rm(root,{recursive:true,force:true});}
});
it("binds grants to the QR version, file and expiry and rejects tampering",()=>{
 const key=Buffer.alloc(32,7),now=Date.now(),expected={publicId:"menu",version:2,fileId:"asset"};
 const token=createPDFGrant(key,{...expected,expires:now+60000});
 expect(checkPDFGrant(key,token,expected,now)).toBe(true);
 for(const change of [{publicId:"other"},{version:3},{fileId:"page"}])expect(checkPDFGrant(key,token,{...expected,...change},now)).toBe(false);
 expect(checkPDFGrant(key,token,expected,now+60001)).toBe(false);
 expect(checkPDFGrant(key,token+"bad",expected,now)).toBe(false);
 expect(checkPDFGrant(Buffer.alloc(32,8),token,expected,now)).toBe(false);
});
it("enforces the local per-owner file quota under concurrent uploads",async()=>{
 const root=await mkdtemp(join(tmpdir(),"qr-pdf-quota-"));
 try {
  const storage=createLocalPDFStorage(root),bytes=new TextEncoder().encode("%PDF-1.7\n%%EOF");
  const results=await Promise.allSettled(Array.from({length:55},(_,i)=>storage.put("alice",`${i}.pdf`,bytes)));
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(50);
  for(const result of results)if(result.status==="rejected")expect(result.reason).toMatchObject({code:"limit"});
  await expect(storage.put("bob","own.pdf",bytes)).resolves.toMatchObject({name:"own.pdf"});
 }finally{await rm(root,{recursive:true,force:true});}
});

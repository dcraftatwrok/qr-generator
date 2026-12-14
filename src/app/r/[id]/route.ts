import { QR_PASSWORD_MIN_LENGTH, QR_PASSWORD_MAX_LENGTH } from "@/domain/qr-password";
import { isPDFDocumentId } from "@/domain/pdf-page";
import { localWelcomeStorage } from "@/infrastructure/welcome/storage";
import { issuePDFGrant, verifyPDFGrant } from "@/infrastructure/pdf/grants";
import { localPDFStorage } from "@/infrastructure/pdf/local-storage";
import { redirectRepository } from "@/infrastructure/library/redirect-repository";
import { resolveQR } from "@/application/qr-redirect";
import { verifyQRPassword } from "@/infrastructure/library/password";
import { defaultQRProperties } from "@/domain/qr-properties";
import { isPublicQRId } from "@/domain/qr-url";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function page(message:string,body="",status=200){return new Response(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>QR Studio</title><style>body{font:16px system-ui;background:#f7f6fa;color:#282333;margin:0;padding:24px}main{max-width:420px;margin:10vh auto;background:white;padding:28px;border:1px solid #e4deed;border-radius:16px}input,select,button{box-sizing:border-box;width:100%;padding:12px;margin:10px 0;font:inherit;border:1px solid #ccc;border-radius:8px}button{background:#7050c5;color:white;border:0}h1{font-size:22px}label{display:block}</style><main><h1>${escape(message)}</h1>${body}</main></html>`,{status,headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});}
type Context={params:Promise<{id:string}>};
async function run(request:Request,context:Context){
 try{
 const {id}=await context.params;if(!isPublicQRId(id))return page("ไม่พบ QR นี้", "",404);
 const qr=await redirectRepository.get(id);if(!qr)return page("ไม่พบ QR นี้","",404);
 const params=new URL(request.url).searchParams;let documentId=params.get('doc');
 const properties=qr.config.properties??defaultQRProperties();
 let country=new URL(request.url).searchParams.get("country")??"",password="";
 if(request.method==="POST"){
  if(request.headers.get("origin")!==`${new URL(request.url).protocol}//${request.headers.get("host")}`||!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return page("คำขอไม่ถูกต้อง","",403);
  const reader=request.body?.getReader();if(!reader)return page("คำขอไม่ถูกต้อง","",400);
  let bytes=0,body="";const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>2048){void reader.cancel();return page("ข้อมูลยาวเกินไป","",413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();
  const form=new URLSearchParams(body);password=form.get("password")??"";country=form.get("country")??country;documentId=form.get('doc')??documentId;
 }
 if(country&&!/^[a-z]{2}$/i.test(country))return page("ประเทศไม่ถูกต้อง","",400);
 const languages=(request.headers.get("accept-language")??"").slice(0,512).split(",").map(s=>({code:s.split(";")[0].trim(),q:Number(/;q=([\d.]+)/.exec(s)?.[1]??1)})).filter(l=>l.q>0).sort((a,b)=>b.q-a.q).map(l=>l.code);
 const result=resolveQR(qr,new Date(),languages,country);
 if(result.error)return page("QR นี้อยู่นอกช่วงเวลาที่เปิดใช้งาน","",410);
 if(new URL(request.url).searchParams.get("welcome")==="1"||new URL(request.url).searchParams.get("cover")==="1"){
  const purpose=new URL(request.url).searchParams.get("cover")==="1"?"cover":"welcome";
  const document=result.pdf?.schemaVersion===2?result.pdf.documents.find(d=>d.enabled&&d.id===documentId):undefined;
  const image=documentId?(purpose==='cover'?document?.cover:undefined):purpose==="cover"?result.pdf?.cover:result.pdf?.welcome?.enabled?result.pdf.welcome.image:undefined;
  if(!qr.ownerId||!image||!await verifyPDFGrant(new URL(request.url).searchParams.get("grant")??"",{publicId:id,version:qr.version,fileId:documentId?`document:${documentId}:cover:${image.id}`:`${purpose}:${image.id}`}))return page("ไม่พบรูปหรือสิทธิ์หมดอายุ","",403);
  const file=await localWelcomeStorage.read(qr.ownerId,image.id);if(!file)return page("ไม่พบรูป","",404);
  return new Response(new Uint8Array(file.bytes),{headers:{...headers,"Content-Type":"image/webp","Content-Security-Policy":"sandbox; default-src 'none'"}});
 }
 if(new URL(request.url).searchParams.get("download")==="1"){
  const document=result.pdf?.schemaVersion===2?result.pdf.documents.find(d=>d.enabled&&d.id===documentId):undefined;
  const source=result.pdf?.schemaVersion===2?document?.source:documentId?undefined:result.pdf?.source;
  if(!qr.ownerId||source?.type!=="upload"||!await verifyPDFGrant(new URL(request.url).searchParams.get("grant")??"",{publicId:id,version:qr.version,fileId:document?`document:${document.id}:file:${source.fileId}`:source.fileId}))return page("ไม่พบไฟล์หรือสิทธิ์หมดอายุ","",403);
  const file=await localPDFStorage.read(qr.ownerId,source.fileId);if(!file)return page("ไม่พบไฟล์ PDF","",404);
  return new Response(new Uint8Array(file.bytes),{headers:{...headers,"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(file.asset.name)}`,"Content-Length":String(file.bytes.length),"Content-Security-Policy":"sandbox; default-src 'none'"}});
 }
 const needsCountry=properties.countries.enabled&&!country;
 const needsPassword=properties.passwordEnabled;
 if(needsCountry||needsPassword&&request.method!=="POST"){
  const countryField=properties.countries.enabled?`<label>ประเทศ / Country<select name="country" required><option value="">เลือกประเทศ</option>${properties.countries.rules.map(r=>`<option value="${escape(r.code.toUpperCase())}" ${r.code.toUpperCase()===country.toUpperCase()?"selected":""}>${escape(r.code.toUpperCase())}</option>`).join("")}<option value="ZZ">อื่น ๆ / Other</option></select></label>`:"";
  const passwordField=needsPassword?`<label>รหัสผ่าน / Password<input type="password" name="password" autocomplete="current-password" minlength="${QR_PASSWORD_MIN_LENGTH}" maxlength="${QR_PASSWORD_MAX_LENGTH}" required></label>`:"";
  const documentField=result.pdf?.schemaVersion===2&&isPDFDocumentId(documentId)?`<input type="hidden" name="doc" value="${documentId}">`:"";
  return page("เปิด QR / Open QR",`<form method="${needsPassword?"post":"get"}" action="/r/${id}">${documentField}${countryField}${passwordField}<button>เปิด / Open</button></form>`);
 }
 if(needsPassword){
  if(!await redirectRepository.allowPasswordAttempt(id))return page("ลองใหม่ในอีก 1 นาที","",429);
  if(!qr.passwordHash||!await verifyQRPassword(password,qr.passwordHash))return page("รหัสผ่านไม่ถูกต้อง",`<a href="/r/${id}${result.pdf?.schemaVersion===2&&isPDFDocumentId(documentId)?`?doc=${documentId}`:""}">ลองอีกครั้ง</a>`,403);
 }
 if(!await redirectRepository.reserveScan(id,qr.version,result.limit))return page("QR นี้ถึงขีดจำกัดการสแกนหรือเพิ่งมีการเปลี่ยนแปลง","",410);
 if(result.pdf){
  const language=languages[0]?.toLowerCase()??"th";
  const locale=language.startsWith("zh")?"zh-CN":language.startsWith("en")?"en":"th";
  const grant=await issuePDFGrant({publicId:id,version:qr.version,fileId:"page"});
  return new Response(null,{status:303,headers:{...headers,Location:`/p/${id}?grant=${grant}&lang=${locale}${result.pdf.schemaVersion===2&&isPDFDocumentId(documentId)?`&doc=${documentId}`:""}`}});
 }
 return new Response(null,{status:302,headers:{...headers,Location:result.url!}});
 }catch{return page("เปิด QR ไม่สำเร็จ กรุณาลองใหม่","",503);}
}
export const GET=run;
export const POST=run;
export async function HEAD(){return new Response(null,{status:405,headers});}

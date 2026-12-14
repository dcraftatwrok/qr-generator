import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
export type PDFGrant={publicId:string;version:number;fileId:string;expires:number};
let keyPromise:Promise<Buffer>|undefined;
async function secret(){
 if(!keyPromise)keyPromise=(async()=>{const dir=join(process.cwd(),".local-data"),path=join(dir,"pdf-grant-key");await mkdir(dir,{recursive:true,mode:0o700});
  try{return await readFile(path);}catch(e){if((e as {code?:string}).code!=="ENOENT")throw e;}
  const key=randomBytes(32);try{await writeFile(path,key,{flag:"wx",mode:0o600});return key;}catch(e){if((e as {code?:string}).code!=="EEXIST")throw e;return readFile(path);}
 })();
 return keyPromise;
}
export function createPDFGrant(key:Uint8Array,value:PDFGrant){const body=Buffer.from(JSON.stringify(value)).toString("base64url");return body+"."+createHmac("sha256",key).update(body).digest("base64url");}
export function checkPDFGrant(key:Uint8Array,token:string,expected:Omit<PDFGrant,"expires">,now=Date.now()){
 if(token.length>1024)return false;const [body,signature,...extra]=token.split(".");if(!body||!signature||extra.length)return false;
 const expectedSig=createHmac("sha256",key).update(body).digest(),actual=Buffer.from(signature,"base64url");
 if(actual.length!==expectedSig.length||!timingSafeEqual(actual,expectedSig))return false;
 try{const grant=JSON.parse(Buffer.from(body,"base64url").toString());return grant.publicId===expected.publicId&&grant.version===expected.version&&grant.fileId===expected.fileId&&Number.isSafeInteger(grant.expires)&&grant.expires>now&&grant.expires<=now+5*60*1000;}catch{return false;}
}
export async function issuePDFGrant(value:Omit<PDFGrant,"expires">){return createPDFGrant(await secret(),{...value,expires:Date.now()+5*60*1000});}
export async function verifyPDFGrant(token:string,value:Omit<PDFGrant,"expires">){return checkPDFGrant(await secret(),token,value);}

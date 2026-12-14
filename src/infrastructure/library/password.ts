import "server-only";
import { isQRPassword } from "@/domain/qr-password";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { LibraryError } from "@/domain/qr-library";
// Bound memory use across concurrent public password attempts in this process.
let active=0;
const waiting:Array<()=>void>=[];
async function derive(value:string,salt:string) {
 if(active>=2){if(waiting.length>=8)throw new LibraryError("limit");await new Promise<void>(resolve=>waiting.push(resolve));}else active++;
 try{return await new Promise<Buffer>((resolve,reject)=>scrypt(value,salt,32,{N:131072,r:8,p:1,maxmem:256*1024*1024},(error,key)=>error?reject(error):resolve(key)));}
 finally{const next=waiting.shift();if(next)next();else active--;}
}
export async function hashQRPassword(value: string) {
 if(!isQRPassword(value)) throw new LibraryError("invalid");
 const salt=randomBytes(16).toString("hex"),key=await derive(value,salt);
 return `scrypt$${salt}$${key.toString("hex")}`;
}
export async function verifyQRPassword(value: string, stored: string) {
 if(!isQRPassword(value)) return false;
 const [algorithm,salt,hash]=stored.split("$");
 if(algorithm!=="scrypt"||!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{64}$/.test(hash))return false;
 return timingSafeEqual(await derive(value,salt),Buffer.from(hash,"hex"));
}

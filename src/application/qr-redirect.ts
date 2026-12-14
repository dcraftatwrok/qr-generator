import { validatePDFPage } from "@/domain/pdf-page";
import type { SavedQRConfig } from "@/domain/qr-library";
import { activeAt, defaultQRProperties, destinationFor } from "@/domain/qr-properties";
export type PublicQR = { ownerId?:string; id:string; version:number; name:string; config:SavedQRConfig; passwordHash:string|null };
export interface QRRedirectRepository {
 get(publicId:string):Promise<PublicQR|null>;
 reserveScan(publicId:string,version:number,max:number|null):Promise<boolean>;
 allowPasswordAttempt(publicId:string):Promise<boolean>;
}
export function resolveQR(qr:PublicQR,now:Date,languages:string[],country:string) {
 const properties=qr.config.properties??defaultQRProperties();
 if(!activeAt(properties,now))return {error:"inactive" as const};
 if(qr.config.pdf){
  try{const pdf=validatePDFPage(qr.config.pdf);return {pdf,limit:properties.scanLimit.enabled?properties.scanLimit.max:null};}catch{return {error:"invalid" as const};}
 }
 const result=destinationFor(qr.config.values.value,properties,languages,country);
 return result.data ? {url:result.data,limit:properties.scanLimit.enabled?properties.scanLimit.max:null} : {error:"invalid" as const};
}

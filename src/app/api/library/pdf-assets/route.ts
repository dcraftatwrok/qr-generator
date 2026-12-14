import { libraryRequest, json, readRequestBytes } from "@/infrastructure/library/http";
import { localPDFStorage } from "@/infrastructure/pdf/local-storage";
import { PDF_MAX_BYTES } from "@/domain/pdf-page";
import { LibraryError } from "@/domain/qr-library";
export const runtime="nodejs";
export async function POST(request:Request){return libraryRequest(request,async owner=>{
 let name:string;try{name=decodeURIComponent(request.headers.get("x-file-name")??"");}catch{throw new LibraryError("invalid");}
 if(!name||name.length>180)throw new LibraryError("invalid");
 const bytes=await readRequestBytes(request,PDF_MAX_BYTES);
 return json(await localPDFStorage.put(owner,name,bytes),201);
},"application/pdf");}

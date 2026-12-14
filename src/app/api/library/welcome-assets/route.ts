import { libraryRequest,json,readRequestBytes } from '@/infrastructure/library/http';
import { localWelcomeStorage,normalizeWelcomeImage } from '@/infrastructure/welcome/storage';
import { IMAGE_MAX_BYTES } from '@/domain/image-asset';
import { LibraryError } from '@/domain/qr-library';
export const runtime='nodejs';
export async function POST(request:Request){return libraryRequest(request,async owner=>{
 let name:string;try{name=decodeURIComponent(request.headers.get('x-file-name')??'');}catch{throw new LibraryError('invalid');}
 if(!name||name.length>180||/[\u0000-\u001f\u007f/\\]/.test(name)||!(/\.(png|jpe?g|webp)$/i.test(name)))throw new LibraryError('invalid');
 const bytes=await readRequestBytes(request,IMAGE_MAX_BYTES);
 return json(await localWelcomeStorage.put(owner,name,await normalizeWelcomeImage(bytes)),201);
},'application/octet-stream');}

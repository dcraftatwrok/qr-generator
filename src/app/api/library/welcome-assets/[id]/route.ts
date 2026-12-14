import { libraryRequest } from '@/infrastructure/library/http';
import { localWelcomeStorage } from '@/infrastructure/welcome/storage';
import { LibraryError } from '@/domain/qr-library';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return libraryRequest(request,async owner=>{
 const {id}=await params,file=await localWelcomeStorage.read(owner,id);
 if(!file)throw new LibraryError('missing');
 return new Response(new Uint8Array(file.bytes),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"}});
});}

import {libraryRequest,json} from '@/infrastructure/library/http';
import {logoLibrary} from '@/infrastructure/library/logo-storage';
export const runtime='nodejs';
export async function DELETE(request:Request,{params}:{params:Promise<{id:string}>}){return libraryRequest(request,async owner=>{await logoLibrary.remove(owner,(await params).id);return json({deleted:true});});}

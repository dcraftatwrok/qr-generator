import {libraryRequest,json,readInput} from '@/infrastructure/library/http';
import {logoLibrary} from '@/infrastructure/library/logo-storage';
export const runtime='nodejs';
export async function GET(request:Request){return libraryRequest(request,async owner=>json({logos:await logoLibrary.list(owner)}));}
export async function POST(request:Request){return libraryRequest(request,async owner=>json(await logoLibrary.save(owner,await readInput(request,64*1024)),201));}

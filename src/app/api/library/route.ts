import { libraryRequest, json, readInput, QR_INPUT_MAX_BYTES } from "@/infrastructure/library/http";
import { qrRepository } from "@/infrastructure/library/repository";
import { isId, LibraryError, validateDetails } from "@/domain/qr-library";
import { contentKinds } from "@/domain/qr-content";
export async function GET(request: Request) { return libraryRequest(request, async owner => {
  const p=new URL(request.url).searchParams, page=Number(p.get('page')??1), search=p.get('search')??'', kind=p.get('kind')??'', folder=p.get('folder')??'', sort=p.get('sort')??'newest';
  if (!Number.isInteger(page)||page<1||page>100||search.length>120||(kind&&!contentKinds.includes(kind as typeof contentKinds[number]))||(folder&&folder!=='none'&&!isId(folder))||!['newest','oldest','name'].includes(sort)) throw new LibraryError('invalid');
  return json(await qrRepository.list(owner,{page,search,kind,folder,favorite:p.get('favorite')==='true',sort:sort as 'newest'|'oldest'|'name'}));
}); }
export async function POST(request: Request) { return libraryRequest(request, async owner => {
  const input=await readInput(request,QR_INPUT_MAX_BYTES);
  if(Object.keys(input).some(k=>!['name','config','folderId','password'].includes(k)))throw new LibraryError('invalid');
  if(input.password !== undefined && typeof input.password !== 'string') throw new LibraryError('invalid');
  return json(await qrRepository.create(owner,validateDetails({...input,note:'',tags:[],folderId:input.folderId ?? null,favorite:false}),input.password as string|undefined),201);
}); }

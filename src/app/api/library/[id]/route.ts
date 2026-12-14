import { libraryRequest, json, readInput, QR_INPUT_MAX_BYTES } from "@/infrastructure/library/http";
import { qrRepository } from "@/infrastructure/library/repository";
import { changeQR, copyQR } from "@/application/qr-library";
import { isId, LibraryError } from "@/domain/qr-library";
type Context={params:Promise<{id:string}>};
async function idOf(context:Context){const {id}=await context.params;if(!isId(id))throw new LibraryError('missing');return id;}
export async function GET(request:Request,context:Context){return libraryRequest(request,async owner=>{const item=await qrRepository.get(owner,await idOf(context));if(!item)throw new LibraryError('missing');return json(item);});}
export async function PATCH(request:Request,context:Context){return libraryRequest(request,async owner=>json(await changeQR(qrRepository,owner,await idOf(context),await readInput(request,QR_INPUT_MAX_BYTES))));}
export async function POST(request:Request,context:Context){return libraryRequest(request,async owner=>{const input=await readInput(request);if(input.action!=='duplicate'||typeof input.name!=='string')throw new LibraryError('invalid');return json(await copyQR(qrRepository,owner,await idOf(context),input.name),201);});}
export async function DELETE(request:Request,context:Context){return libraryRequest(request,async owner=>{const input=await readInput(request);if(!Number.isInteger(input.version))throw new LibraryError('invalid');await qrRepository.remove(owner,await idOf(context),input.version as number);return json({deleted:true});});}

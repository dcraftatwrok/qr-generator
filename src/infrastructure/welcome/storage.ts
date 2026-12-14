import 'server-only';
import sharp from 'sharp';
import { join } from 'node:path';
import { createLocalAssetStorage } from '@/infrastructure/assets/local-storage';
import { IMAGE_MAX_BYTES } from '@/domain/image-asset';
import { LibraryError } from '@/domain/qr-library';
export async function normalizeWelcomeImage(bytes:Uint8Array){
 if(!bytes.length||bytes.length>IMAGE_MAX_BYTES)throw new LibraryError('invalid');
 const b=Buffer.from(bytes);
 const raster=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||(b[0]===255&&b[1]===216&&b[2]===255)||(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP');
 if(!raster)throw new LibraryError('invalid');
 try{
  const image=sharp(b,{limitInputPixels:16_000_000,failOn:'error'});
  const meta=await image.metadata();
  if(!['png','jpeg','webp'].includes(meta.format??'')||(meta.pages??1)>1)throw new Error('invalid');
  const output=await image.rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
  if(output.length>IMAGE_MAX_BYTES)throw new Error('invalid');
  return output;
 }catch{throw new LibraryError('invalid');}
}
export const localWelcomeStorage=createLocalAssetStorage(join(process.cwd(),'.local-data','welcome'),{extension:'webp',valid:(name,bytes)=>/\.(png|jpe?g|webp)$/i.test(name)&&bytes.length<=IMAGE_MAX_BYTES&&Buffer.from(bytes).toString('ascii',8,12)==='WEBP'});

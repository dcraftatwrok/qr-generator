import 'server-only';
import {join} from 'node:path';
import {createLocalAssetStorage} from '@/infrastructure/assets/local-storage';
import {sanitizeSavedLogo} from './logo';
import {createLogoLibrary,type LogoLibraryStorage} from '@/application/logo-library';
import {LOGO_LIBRARY_MAX_BYTES,LOGO_LIBRARY_MAX_COUNT,type SavedLogo} from '@/domain/logo-library';
import {validateQRLogo} from '@/domain/qr-decoration';
import {LibraryError} from '@/domain/qr-library';
export function createLocalLogoStorage(root:string):LogoLibraryStorage {
 const files=createLocalAssetStorage(root,{extension:'png',maxAssets:LOGO_LIBRARY_MAX_COUNT,maxBytes:LOGO_LIBRARY_MAX_BYTES,valid:(_,b)=>b.length>0&&b.length<52*1024&&Buffer.from(b).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))});
 return {
  async list(owner){
   const result:SavedLogo[]=[];
   for(const asset of await files.list(owner)){
    const file=await files.read(owner,asset.id);
    if(file)result.push({id:asset.id,name:asset.name,logo:{type:'upload',data:`data:image/png;base64,${Buffer.from(file.bytes).toString('base64')}`}});
   }return result.sort((a,b)=>a.name.localeCompare(b.name));
  },
  async put(owner,name,input){
   let logo;try{logo=await sanitizeSavedLogo(validateQRLogo(input));}catch{throw new LibraryError('invalid');}
   if(logo?.type!=='upload')throw new LibraryError('invalid');
   const asset=await files.put(owner,name,Buffer.from(logo.data.split(',')[1],'base64'));
   return {id:asset.id,name:asset.name,logo};
  },
  remove:(owner,id)=>files.remove(owner,id)
 };
}
export const logoLibrary=createLogoLibrary(createLocalLogoStorage(join(process.cwd(),'.local-data','logos')));

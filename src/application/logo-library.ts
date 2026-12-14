import {logoName,type SavedLogo} from '@/domain/logo-library';
import {isId,LibraryError} from '@/domain/qr-library';
export interface LogoLibraryStorage {
 list(owner:string):Promise<SavedLogo[]>;
 put(owner:string,name:string,logo:unknown):Promise<SavedLogo>;
 remove(owner:string,id:string):Promise<boolean>;
}
export function createLogoLibrary(storage:LogoLibraryStorage){return {
 list:(owner:string)=>storage.list(owner),
 save:async(owner:string,input:Record<string,unknown>)=>storage.put(owner,logoName(input.name),input.logo),
 async remove(owner:string,id:string){if(!isId(id))throw new LibraryError('invalid');if(!await storage.remove(owner,id))throw new LibraryError('missing');}
};}

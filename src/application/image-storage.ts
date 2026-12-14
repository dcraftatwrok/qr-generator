import type { AssetStorage } from './asset-storage';
import type { ImageAsset } from '@/domain/image-asset';
import { LibraryError } from '@/domain/qr-library';
export async function assertImageOwned(storage:AssetStorage,owner:string,image?:ImageAsset){
 if(!image)return;
 const asset=await storage.metadata(owner,image.id);
 if(!asset||asset.name!==image.name||asset.size!==image.size)throw new LibraryError('invalid');
}

export type StoredAsset = { id:string; name:string; size:number };
export interface AssetStorage {
 put(owner:string,name:string,bytes:Uint8Array):Promise<StoredAsset>;
 metadata(owner:string,id:string):Promise<StoredAsset|null>;
 read(owner:string,id:string):Promise<{asset:StoredAsset;bytes:Uint8Array}|null>;
}

export interface AssetCollectionStorage extends AssetStorage {
 list(owner:string):Promise<StoredAsset[]>;
 remove(owner:string,id:string):Promise<boolean>;
}

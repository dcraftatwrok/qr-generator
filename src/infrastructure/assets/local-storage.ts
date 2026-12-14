import "server-only";
import { mkdir, readFile, writeFile, readdir, stat, unlink } from "node:fs/promises";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import type { AssetCollectionStorage, StoredAsset } from "@/application/asset-storage";
import { isId, LibraryError } from "@/domain/qr-library";
// Runtime uploads are external data, never build-time assets to bundle.
const locks=new Map<string,Promise<void>>();
export function createLocalAssetStorage(root:string,policy:{extension:string;valid:(name:string,bytes:Uint8Array)=>boolean;maxAssets?:number;maxBytes?:number}):AssetCollectionStorage {
 const folder=(owner:string)=>join(/* turbopackIgnore: true */ root,createHash("sha256").update(owner).digest("hex"));
 async function metadata(owner:string,id:string):Promise<StoredAsset|null>{
  if(!isId(id))return null;
  try {const asset=JSON.parse(await readFile(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ folder(owner),`${id}.json`),"utf8")) as StoredAsset;
   const file=await stat(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ folder(owner),`${id}.${policy.extension}`));
   if(asset.id!==id||asset.size!==file.size||!file.isFile())return null;return asset;
  }catch(error){if((error as {code?:string}).code==="ENOENT")return null;throw error;}
 }
 async function exclusive<T>(owner:string,run:()=>Promise<T>):Promise<T>{
  const dir=folder(owner),previous=locks.get(dir)??Promise.resolve();
  let release!:()=>void;const lock=new Promise<void>(resolve=>{release=resolve;});locks.set(dir,lock);await previous;
  try{return await run();}finally{release();if(locks.get(dir)===lock)locks.delete(dir);}
 }
 return {
  async put(owner,name,bytes){
   if(!policy.valid(name,bytes)||name.length>180||/[\u0000-\u001f\u007f/\\]/.test(name))throw new LibraryError("invalid");
   return exclusive(owner,async()=>{const dir=folder(owner);
    await mkdir(dir,{recursive:true,mode:0o700});
    const names=(await readdir(/* turbopackIgnore: true */ dir)).filter(n=>n.endsWith(`.${policy.extension}`));
    const sizes=await Promise.all(names.map(n=>stat(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ dir,n))));
    if(names.length>=(policy.maxAssets??50)||sizes.reduce((sum,s)=>sum+s.size,0)+bytes.length>(policy.maxBytes??100*1024*1024))throw new LibraryError("limit");
    const asset={id:randomUUID(),name,size:bytes.length};
    const path=join(/* turbopackIgnore: true */ dir,`${asset.id}.${policy.extension}`);
    await writeFile(path,bytes,{flag:"wx",mode:0o600});
    try {await writeFile(join(/* turbopackIgnore: true */ dir,`${asset.id}.json`),JSON.stringify(asset),{flag:"wx",mode:0o600});}
    catch(error){await unlink(path);throw error;}
    return asset;
   });
  }, metadata,
  async list(owner){return exclusive(owner,async()=>{
   let names:string[];try{names=await readdir(/* turbopackIgnore: true */ folder(owner));}catch(error){if((error as {code?:string}).code==='ENOENT')return [];throw error;}
   const assets=await Promise.all(names.filter(n=>n.endsWith('.json')).map(n=>metadata(owner,n.slice(0,-5))));
   return assets.filter((a):a is StoredAsset=>a!==null);
  });},
  async remove(owner,id){return exclusive(owner,async()=>{
   if(!await metadata(owner,id))return false;
   await unlink(join(/* turbopackIgnore: true */ folder(owner),`${id}.${policy.extension}`));
   await unlink(join(/* turbopackIgnore: true */ folder(owner),`${id}.json`));return true;
  });},
  async read(owner,id){return exclusive(owner,async()=>{const asset=await metadata(owner,id);return asset?{asset,bytes:await readFile(/* turbopackIgnore: true */ join(/* turbopackIgnore: true */ folder(owner),`${id}.${policy.extension}`))}:null;});}
 };
}

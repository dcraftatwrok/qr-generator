import {it,expect,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {createLocalLogoStorage} from './logo-storage';
import {createLogoLibrary} from '@/application/logo-library';
import {createLocalAssetStorage} from '@/infrastructure/assets/local-storage';
const image=async()=>({type:'upload',data:`data:image/png;base64,${(await sharp({create:{width:96,height:96,channels:4,background:'red'}}).png().withMetadata().toBuffer()).toString('base64')}`});
it('persists sanitized logos across instances, isolates owners and deletes without changing QR snapshots',async()=>{
 const root=await mkdtemp(join(tmpdir(),'qr-logo-'));
 try{
  const lib=createLogoLibrary(createLocalLogoStorage(root)),logo=await image();
  const saved=await lib.save('alice',{name:'  ร้านของฉัน  ',logo});expect(saved.name).toBe('ร้านของฉัน');
  const metadata=await sharp(Buffer.from(saved.logo.data.split(',')[1],'base64')).metadata();expect(metadata.exif).toBeUndefined();expect(metadata.width).toBe(96);
  const reopened=createLogoLibrary(createLocalLogoStorage(root));expect(await reopened.list('alice')).toEqual([saved]);expect(await reopened.list('bob')).toEqual([]);
  await expect(reopened.remove('bob',saved.id)).rejects.toMatchObject({code:'missing'});expect(await reopened.list('alice')).toHaveLength(1);
  const qr={logo:{...saved.logo}};await reopened.remove('alice',saved.id);expect(await lib.list('alice')).toEqual([]);expect(qr.logo).toEqual(saved.logo);
  await expect(lib.remove('alice',saved.id)).rejects.toMatchObject({code:'missing'});await expect(lib.remove('alice','../secret')).rejects.toMatchObject({code:'invalid'});
  for(const name of ['', '../x','a\\b','a\nb','x'.repeat(81),42])await expect(lib.save('alice',{name,logo})).rejects.toMatchObject({code:'invalid'});
  for(const bad of [{type:'preset',id:'link'},undefined,{type:'upload',data:'data:image/svg+xml,<svg/>'},{type:'upload',data:'data:image/png;base64,iVBORw0KGgoAAAA='}])await expect(lib.save('alice',{name:'test',logo:bad})).rejects.toMatchObject({code:'invalid'});
  expect(await lib.list('alice')).toEqual([]);
 }finally{await rm(root,{recursive:true,force:true});}
});
it('enforces 50 logos under concurrent saves and releases capacity after deletion',async()=>{
 const root=await mkdtemp(join(tmpdir(),'qr-logo-quota-'));
 try{
  const lib=createLogoLibrary(createLocalLogoStorage(root)),logo=await image();const results=await Promise.allSettled(Array.from({length:52},(_,i)=>lib.save('alice',{name:`Logo ${i}`,logo})));
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(50);for(const r of results)if(r.status==='rejected')expect(r.reason).toMatchObject({code:'limit'});
  const list=await lib.list('alice');await lib.remove('alice',list[0].id);await expect(lib.save('alice',{name:'Replacement',logo})).resolves.toHaveProperty('id');await expect(lib.save('bob',{name:'Own logo',logo})).resolves.toHaveProperty('id');
 }finally{await rm(root,{recursive:true,force:true});}
});
it('enforces collection byte quotas and serializes read/delete safely',async()=>{
 const root=await mkdtemp(join(tmpdir(),'qr-logo-bytes-'));
 try{
  const files=createLocalAssetStorage(root,{extension:'png',valid:()=>true,maxBytes:5});const a=await files.put('alice','a',new Uint8Array(3));
  await expect(files.put('alice','b',new Uint8Array(3))).rejects.toMatchObject({code:'limit'});
  const result=await Promise.all([files.read('alice',a.id),files.remove('alice',a.id),files.read('alice',a.id)]);expect(result[0]).toHaveProperty('asset.id',a.id);expect(result[1]).toBe(true);expect(result[2]).toBeNull();await expect(files.put('alice','b',new Uint8Array(5))).resolves.toHaveProperty('size',5);
 }finally{await rm(root,{recursive:true,force:true});}
});

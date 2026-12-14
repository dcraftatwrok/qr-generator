import {it,expect,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import sharp from 'sharp';
import {sanitizeSavedLogo} from './logo';
it('decodes and re-encodes a bounded PNG, strips metadata, rejects forged or oversized images',async()=>{
 const data=await sharp({create:{width:96,height:96,channels:4,background:'#754dcc'}}).png().withMetadata().toBuffer();
 const value=await sanitizeSavedLogo({type:'upload',data:`data:image/png;base64,${data.toString('base64')}`});
 expect(value?.type).toBe('upload');if(value?.type!=='upload')throw new Error();
 const meta=await sharp(Buffer.from(value.data.split(',')[1],'base64')).metadata();expect(meta.width).toBe(96);expect(meta.exif).toBeUndefined();expect(meta.icc).toBeUndefined();
 const big=await sharp({create:{width:97,height:96,channels:4,background:'white'}}).png().toBuffer();
 for(const png of [big,Buffer.from('iVBORw0KGgoAAAA','base64'),data.subarray(0,30)])await expect(sanitizeSavedLogo({type:'upload',data:`data:image/png;base64,${png.toString('base64')}`})).rejects.toThrow('invalid');
 expect(await sanitizeSavedLogo({type:'preset',id:'link'})).toEqual({type:'preset',id:'link'});
});
it('rejects malicious image data on both repository writes before database access',async()=>{
 const {qrRepository}=await import('./repository');
 const {neonConfig}=await import('@neondatabase/serverless');
 const before=neonConfig.fetchFunction,fetch=vi.fn();neonConfig.fetchFunction=fetch;
 const d={name:'Logo',note:'',tags:[],favorite:false,folderId:null,config:{kind:'url' as const,values:{value:'https://example.com/'},color:'#172b36',shape:'square' as const,size:512,frame:'none' as const,frameColor:'#164c42',brand:'',caption:'',logo:{type:'upload' as const,data:'data:image/png;base64,iVBORw0KGgoAAAA='}}};
 try {await expect(qrRepository.create('owner',d)).rejects.toThrow('invalid');await expect(qrRepository.update('owner','id',1,d)).rejects.toThrow('invalid');expect(fetch).not.toHaveBeenCalled();}finally{neonConfig.fetchFunction=before;}
});

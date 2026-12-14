import {expect,it,vi} from 'vitest';
import {assertPDFAssetsOwned} from './pdf-storage';
import {defaultPDFPage,type PDFCollection} from '@/domain/pdf-page';
it('checks every PDF and image reference including hidden documents against the owner',async()=>{
 const {source,...base}=defaultPDFPage();const image={id:'cover',name:'cover.webp',size:5};
 const pdf:PDFCollection={...base,schemaVersion:2,startView:'list',documents:[{id:'one',enabled:true,title:'One',description:'',button:'',source:{type:'upload',fileId:'one-file',name:'one.pdf',size:10}},{id:'two',enabled:false,title:'Two',description:'',button:'',source:{type:'upload',fileId:'two-file',name:'two.pdf',size:20},cover:image}]};
 const files={put:vi.fn(),read:vi.fn(),metadata:vi.fn(async(owner,id)=>owner==='alice'?({id,name:id==='one-file'?'one.pdf':'two.pdf',size:id==='one-file'?10:20}):null)};
 const images={put:vi.fn(),read:vi.fn(),metadata:vi.fn(async(owner)=>owner==='alice'?image:null)};
 await expect(assertPDFAssetsOwned(files,images,'alice',pdf)).resolves.toBeUndefined();expect(files.metadata).toHaveBeenCalledWith('alice','two-file');expect(images.metadata).toHaveBeenCalledWith('alice','cover');
 await expect(assertPDFAssetsOwned(files,images,'bob',pdf)).rejects.toMatchObject({code:'invalid'});
 images.metadata.mockResolvedValue(null as never);await expect(assertPDFAssetsOwned(files,images,'alice',pdf)).rejects.toMatchObject({code:'invalid'});
});

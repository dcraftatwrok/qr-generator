import {expect,it,vi} from 'vitest';
vi.mock('server-only',()=>({}));
import sharp from 'sharp';
import {normalizeWelcomeImage} from './storage';
import {assertWelcomeImageOwned} from '@/application/welcome-storage';
it('decodes raster images, bounds dimensions, strips metadata and outputs WebP',async()=>{
 const input=await sharp({create:{width:2000,height:100,channels:3,background:'#245c4c'}}).jpeg().withMetadata({exif:{IFD0:{Artist:'Private metadata'}}}).toBuffer();
 const output=await normalizeWelcomeImage(input),meta=await sharp(output).metadata();
 expect(meta.format).toBe('webp');expect(meta.width).toBe(1600);expect(meta.exif).toBeUndefined();
 await expect(normalizeWelcomeImage(await sharp({create:{width:2,height:2,channels:3,background:'red'}}).png().toBuffer())).resolves.toBeInstanceOf(Buffer);
 await expect(normalizeWelcomeImage(output)).resolves.toBeInstanceOf(Buffer);
});
it('rejects SVG, disguised files, truncation and oversized images',async()=>{
 for(const input of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),Buffer.from('<script>x</script>'),Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(5*1024*1024+1)])await expect(normalizeWelcomeImage(input)).rejects.toMatchObject({code:'invalid'});
});
it('verifies image ownership and metadata before saving even when the screen is disabled',async()=>{
 const image={id:'image-id',name:'welcome.png',size:20},storage={metadata:vi.fn(async owner=>owner==='alice'?image:null),put:vi.fn(),read:vi.fn()};
 await expect(assertWelcomeImageOwned(storage,'alice',{enabled:true,seconds:2.5,image})).resolves.toBeUndefined();
 await expect(assertWelcomeImageOwned(storage,'bob',{enabled:false,seconds:2.5,image})).rejects.toMatchObject({code:'invalid'});
 await expect(assertWelcomeImageOwned(storage,'alice',{enabled:true,seconds:2.5,image:{...image,size:30}})).rejects.toMatchObject({code:'invalid'});
});
it('rejects raster pixel dimensions beyond the decoder limit',async()=>{
 const input=await sharp({create:{width:4100,height:4000,channels:3,background:'#ffffff'}}).png().toBuffer();
 await expect(normalizeWelcomeImage(input)).rejects.toMatchObject({code:'invalid'});
});

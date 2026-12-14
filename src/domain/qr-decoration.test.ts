import {it,expect} from 'vitest';
import {validateQRLogo,qrShapes,logoImageDimensions,LOGO_DATA_LIMIT} from './qr-decoration';
import {validateConfig} from './qr-library';
const config={kind:'url',values:{value:'https://example.com'},color:'#172b36',shape:'square',size:1024,frame:'none',frameColor:'#164c42',brand:'',caption:''};
it('accepts all style IDs and optional logos without changing legacy records',()=>{
 expect(validateConfig(config)).toEqual(config);
 for(const shape of qrShapes)expect(validateConfig({...config,shape,logo:{type:'preset',id:'link'}})).toMatchObject({shape,logo:{type:'preset',id:'link'}});
 for(const logo of [{type:'preset',id:'unknown'},{type:'upload',data:'https://example.com/logo.png'},{type:'upload',data:'data:image/svg+xml;base64,PHN2Zz4='},{type:'upload',data:'data:image/png;base64,iVBORw0KGgo'+'A'.repeat(LOGO_DATA_LIMIT)},{type:'preset',id:'link',path:'<script>'}])expect(()=>validateConfig({...config,logo})).toThrow('invalid');
 expect(validateQRLogo(undefined)).toBeUndefined();
});
it('bounds compressed image dimensions before allocating a bitmap',()=>{
 const bytes=new Uint8Array(24);bytes.set([137,80,78,71,13,10,26,10]);bytes.set([73,72,68,82],12);const view=new DataView(bytes.buffer);view.setUint32(16,96);view.setUint32(20,96);
 expect(logoImageDimensions(bytes)).toEqual({width:96,height:96,type:'image/png'});
 view.setUint32(16,100000);expect(()=>logoImageDimensions(bytes)).toThrow();
 for(const data of [new Uint8Array(),new TextEncoder().encode('<svg/>'),new Uint8Array([255,216,255,192,0,2])])expect(()=>logoImageDimensions(data)).toThrow();
});
it('rejects animated PNG before browser decoding',()=>{
 // A PNG header followed by the APNG animation-control chunk.
 const bytes=new Uint8Array(53);bytes.set([137,80,78,71,13,10,26,10]);const view=new DataView(bytes.buffer);view.setUint32(8,13);view.setUint32(12,0x49484452);view.setUint32(16,96);view.setUint32(20,96);view.setUint32(33,8);view.setUint32(37,0x6163544c);
 expect(()=>logoImageDimensions(bytes)).toThrow('invalidLogo');
});

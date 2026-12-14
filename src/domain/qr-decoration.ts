// Portable settings shared by the editor, saved records and renderer.
export const qrShapes = ['square','rounded','extra-rounded','dots','classy','classy-rounded','horizontal','vertical','beveled','arrow','star','diamond','flower','clover','plus','rounded-plus','heart','sparkle','scattered'] as const;
export type QRShape = typeof qrShapes[number];
export const logoPresets = ['phone','link','location','wifi','contact','email','scan','shop','menu','scan-me','paypal','bitcoin'] as const;
export type LogoPreset = typeof logoPresets[number];
export type QRLogo = {type:'preset';id:LogoPreset} | {type:'upload';data:string};
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_MAX_PIXELS = 16_000_000;
export const LOGO_EDGE = 96;
export const LOGO_DATA_LIMIT = 52 * 1024;
export const isQRShape = (v:unknown):v is QRShape => typeof v === 'string' && qrShapes.includes(v as QRShape);
export function validateQRLogo(v:unknown):QRLogo|undefined {
 if(v===undefined)return undefined;
 if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('invalidLogo');
 const x=v as Record<string,unknown>;
 if(x.type==='preset'&&Object.keys(x).length===2&&logoPresets.includes(x.id as LogoPreset))return {type:'preset',id:x.id as LogoPreset};
 // Only a bounded PNG data URL is allowed; full decoding/re-encoding belongs
 // to the image adapter at the server trust boundary, never to this domain.
 if(x.type==='upload'&&Object.keys(x).length===2&&typeof x.data==='string'&&x.data.length<=LOGO_DATA_LIMIT&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(x.data))return {type:'upload',data:x.data};
 throw new Error('invalidLogo');
}
// Inspect dimensions before decoding a potentially very large compressed image.
export function logoImageDimensions(bytes:Uint8Array):{width:number;height:number;type:'image/png'|'image/jpeg'} {
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let width=0,height=0,type:'image/png'|'image/jpeg';
 if(bytes.length>=24&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)&&view.getUint32(12)===0x49484452){
  type='image/png';width=view.getUint32(16);height=view.getUint32(20);
  for(let at=8;at+12<=bytes.length;){const length=view.getUint32(at);if(at+12+length>bytes.length)throw new Error('invalidLogo');if(view.getUint32(at+4)===0x6163544c)throw new Error('invalidLogo');at+=12+length;}
 }
 else if(bytes[0]===255&&bytes[1]===216){
  type='image/jpeg';let at=2;
  while(at+4<=bytes.length){
   if(bytes[at++]!==255)throw new Error('invalidLogo');
   while(bytes[at]===255)at++;
   const marker=bytes[at++];if(marker===0xda||marker===0xd9)break;
   if(at+2>bytes.length)break;const length=view.getUint16(at);
   if(length<2||at+length>bytes.length)throw new Error('invalidLogo');
   if([0xc0,0xc1,0xc2].includes(marker)&&length>=8){height=view.getUint16(at+3);width=view.getUint16(at+5);break;}at+=length;
  }
 }else throw new Error('invalidLogo');
 if(!width||!height||width>8192||height>8192||width*height>LOGO_MAX_PIXELS)throw new Error('invalidLogo');
 return {width,height,type};
}

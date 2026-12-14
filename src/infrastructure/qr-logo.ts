'use client';
import { LOGO_MAX_BYTES, LOGO_EDGE, logoImageDimensions, validateQRLogo, type QRLogo } from '@/domain/qr-decoration';
export async function prepareQRLogo(file:File):Promise<QRLogo> {
 if(!file.size||file.size>LOGO_MAX_BYTES||!['image/png','image/jpeg'].includes(file.type))throw new Error('invalidLogo');
 const bytes=new Uint8Array(await file.arrayBuffer());
 const dimensions=logoImageDimensions(bytes);
 if(dimensions.type!==file.type)throw new Error('invalidLogo');
 const bitmap=await createImageBitmap(file);
 try {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=LOGO_EDGE;
  const context=canvas.getContext('2d');if(!context)throw new Error('invalidLogo');
  const ratio=Math.min(LOGO_EDGE/bitmap.width,LOGO_EDGE/bitmap.height);
  const w=bitmap.width*ratio,h=bitmap.height*ratio;
  context.drawImage(bitmap,(LOGO_EDGE-w)/2,(LOGO_EDGE-h)/2,w,h);
  return validateQRLogo({type:'upload',data:canvas.toDataURL('image/png')})!;
 } finally {bitmap.close();}
}

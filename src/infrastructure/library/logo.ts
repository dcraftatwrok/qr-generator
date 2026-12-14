import 'server-only';
import sharp from 'sharp';
import { LOGO_EDGE, validateQRLogo, type QRLogo } from '@/domain/qr-decoration';
import { LibraryError } from '@/domain/qr-library';
// Re-encode uploaded images before persistence, even if a client bypasses the UI.
export async function sanitizeSavedLogo(input:QRLogo|undefined):Promise<QRLogo|undefined>{
 try {
  const logo=validateQRLogo(input);if(logo?.type!=='upload')return logo;
  const buffer=Buffer.from(logo.data.slice('data:image/png;base64,'.length),'base64');
  const image=sharp(buffer,{limitInputPixels:LOGO_EDGE*LOGO_EDGE,failOn:'warning'});
  const meta=await image.metadata();
  if(meta.format!=='png'||meta.width!==LOGO_EDGE||meta.height!==LOGO_EDGE||(meta.pages??1)!==1)throw new Error();
  const clean=await image.png().toBuffer();
  return validateQRLogo({type:'upload',data:`data:image/png;base64,${clean.toString('base64')}`});
 }catch{throw new LibraryError('invalid');}
}

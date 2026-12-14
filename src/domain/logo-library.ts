import {LibraryError} from './qr-library';
import type {QRLogo} from './qr-decoration';
export const LOGO_LIBRARY_MAX_COUNT=50;
export const LOGO_LIBRARY_MAX_BYTES=2*1024*1024;
export type SavedLogo={id:string;name:string;logo:Extract<QRLogo,{type:'upload'}>};
export function logoName(value:unknown):string {
 if(typeof value!=='string'||!value.trim()||value.trim().length>80||/[\u0000-\u001f\u007f/\\]/.test(value))throw new LibraryError('invalid');
 return value.trim();
}

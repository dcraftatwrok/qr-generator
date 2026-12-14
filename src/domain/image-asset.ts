export const IMAGE_MAX_BYTES=5*1024*1024;
export type ImageAsset={id:string;name:string;size:number};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validateImageAsset(i:unknown):ImageAsset{
  if(!object(i)||Object.keys(i).some(k=>!['id','name','size'].includes(k))||typeof i.id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(i.id)||typeof i.name!=='string'||!i.name.trim()||i.name.length>180||/[\u0000-\u001f\u007f/\\]/.test(i.name)||typeof i.size!=='number'||!Number.isInteger(i.size)||i.size<1||i.size>IMAGE_MAX_BYTES)throw new Error('invalidImage');
  return {id:i.id,name:i.name,size:i.size};
}

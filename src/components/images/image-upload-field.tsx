"use client";
import { useEffect,useRef,useState } from 'react';
import { Trash2,Upload } from 'lucide-react';
import { type ImageAsset } from '@/domain/image-asset';
import type { Locale } from '@/i18n/messages';
import { uploadImage, ImageUploadError } from "@/infrastructure/images/client";
import { imageMessages } from '@/i18n/image-messages';
export function ImageUploadField({id,label,value,onChange,locale}:{id:string;label:string;value?:ImageAsset;onChange:(image:ImageAsset|undefined)=>void;locale:Locale}){
 const t=imageMessages[locale];
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const input=useRef<HTMLInputElement>(null),callback=useRef(onChange),active=useRef(true),controller=useRef<AbortController|null>(null);callback.current=onChange;
 useEffect(()=>{active.current=true;return()=>{active.current=false;controller.current?.abort();};},[]);
 async function upload(file:File){
  setError('');
  setBusy(true);controller.current=new AbortController();
  try{
   const result=await uploadImage(file,controller.current.signal);
   if(active.current)callback.current(result);
  }catch(e){if(active.current)setError(e instanceof ImageUploadError ? e.code==='limit'?t.limit:e.code==='invalid'?t.invalid:t.error : t.error);}finally{if(active.current)setBusy(false);if(input.current)input.current.value='';}
 }
 return <div className="image-upload-field">
   <label className="welcome-image-label" htmlFor={id}>{label}</label>
   <input id={id} type="file" accept="image/png,image/jpeg,image/webp" hidden ref={input} disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/>
   <div className="welcome-upload">
    {value?<><img alt={value.name} src={`/api/library/welcome-assets/${value.id}`}/><span>{value.name}</span></>:<Upload size={22}/>}
    <button type="button" className="library-secondary" disabled={busy} onClick={()=>input.current?.click()}>{busy?t.uploading:value?t.replace:t.choose}</button>
    {value&&<button type="button" className="welcome-remove" aria-label={t.remove} disabled={busy} onClick={()=>onChange(undefined)}><Trash2 size={18}/></button>}
   </div><p className="field-help">{t.imageHelp}</p>
   {error&&<p role="alert" className="field-error">{error}</p>}
 </div>;
}

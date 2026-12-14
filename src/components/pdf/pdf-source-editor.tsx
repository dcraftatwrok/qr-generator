"use client";
import {useEffect,useRef,useState} from 'react';
import {Upload,FileText,CheckCircle2} from 'lucide-react';
import {Select} from '../ui/select';
import type {PDFSource} from '@/domain/pdf-page';
import {uploadPDF,PDFUploadError} from '@/infrastructure/pdf/client';
import {pdfMessages} from '@/i18n/pdf-messages';
import type {Locale} from '@/i18n/messages';
export function PDFSourceEditor({value,onChange,locale,id='pdf',onBusyChange}:{value:PDFSource;onChange:(source:PDFSource,name?:string)=>void;locale:Locale;id?:string;onBusyChange?:(busy:boolean)=>void}){
 const t=pdfMessages[locale],input=useRef<HTMLInputElement>(null),change=useRef(onChange),busyChange=useRef(onBusyChange);change.current=onChange;busyChange.current=onBusyChange;
 const [source,setSource]=useState<'upload'|'url'>(value.type==='upload'||!value.url?'upload':'url'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef(true),controller=useRef<AbortController|null>(null),uploadRef=useRef<PDFSource|null>(value.type==='upload'?value:null),urlRef=useRef(value.type==='url'?value.url:'');
 useEffect(()=>{active.current=true;return()=>{active.current=false;controller.current?.abort();busyChange.current?.(false);};},[]);
 useEffect(()=>{busyChange.current?.(busy);},[busy]);
 async function upload(file:File){setError('');setBusy(true);const request=new AbortController();controller.current=request;
  try{const next=await uploadPDF(file,request.signal);if(!active.current||request.signal.aborted)return;uploadRef.current=next;change.current(next,file.name.replace(/\.pdf$/i,'').slice(0,120));}
  catch(e){if(active.current&&!request.signal.aborted)setError(e instanceof PDFUploadError?e.code==='limit'?t.limit:e.code==='invalid'?t.fileInvalid:t.uploadError:t.uploadError);}
  finally{if(active.current)setBusy(false);if(input.current)input.current.value='';}
 }
 return <>
  <label className="library-field" htmlFor={`${id}-source`}>{t.source}<Select id={`${id}-source`} value={source} disabled={busy} onChange={e=>{const type=e.target.value as 'url'|'upload';setSource(type);setError('');if(value.type==='url')urlRef.current=value.url;onChange(type==='url'?{type:'url',url:urlRef.current}:uploadRef.current??{type:'url',url:''});}}><option value="upload">{t.upload}</option><option value="url">{t.link}</option></Select></label>
  {source==='upload'?<div className="pdf-upload-box"><input ref={input} id={`${id}-file`} type="file" accept="application/pdf,.pdf" hidden disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/>
   {value.type==='upload'?<div className="pdf-uploaded"><FileText size={28}/><div><strong>{value.name}</strong><small>{(value.size/1024/1024).toFixed(1)} MB · {t.fileReady}</small></div><CheckCircle2 size={18}/></div>:<><Upload size={26}/><p>{t.uploadHelp}</p></>}
   <button className="library-secondary" type="button" disabled={busy} onClick={()=>input.current?.click()}>{busy?t.uploading:value.type==='upload'?t.replace:t.choose}</button><small>{t.localUpload}</small>
  </div>:<label className="library-field" htmlFor={`${id}-url`}>{t.link}<input id={`${id}-url`} type="url" value={value.type==='url'?value.url:''} onChange={e=>onChange({type:'url',url:e.target.value})} maxLength={800} placeholder="https://example.com/catalog.pdf" aria-describedby={`${id}-source-help`}/><small id={`${id}-source-help`}>{t.sourceHelp}</small></label>}
  {error&&<p role="alert" className="field-error">{error}</p>}
 </>;
}

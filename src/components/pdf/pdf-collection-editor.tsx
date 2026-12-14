"use client";
import {useEffect,useRef,useState} from 'react';
import {ArrowUp,ArrowDown,GripVertical,Trash2,Plus,Upload} from 'lucide-react';
import {Select} from '../ui/select';
import {SettingsToggle} from '../ui/settings-section';
import {ImageUploadField} from '../images/image-upload-field';
import {PDFSourceEditor} from './pdf-source-editor';
import {PDFDocumentFields} from './pdf-document-fields';
import {PDF_MAX_DOCUMENTS,withinPDFCollectionCapacity,pdfUploadedBytes,validatePDFDocument,type PDFCollection,type PDFDocument} from '@/domain/pdf-page';
import {uploadPDF,PDFUploadError} from '@/infrastructure/pdf/client';
import {pdfCollectionMessages} from '@/i18n/pdf-collection-messages';
import {pdfMessages} from '@/i18n/pdf-messages';
import type {Locale} from '@/i18n/messages';
type Pending={id:string;file:File;state:'queued'|'uploading'|'failed';error?:string};
export function PDFCollectionEditor({value,onChange,locale,onBusyChange}:{value:PDFCollection;onChange:(value:PDFCollection)=>void;locale:Locale;onBusyChange?:(busy:boolean)=>void}){
 const t=pdfCollectionMessages[locale],p=pdfMessages[locale],latest=useRef(value),change=useRef(onChange),busyChange=useRef(onBusyChange);latest.current=value;change.current=onChange;busyChange.current=onBusyChange;
 const [pending,setPending]=useState<Pending[]>([]),[uploading,setUploading]=useState(false),[error,setError]=useState(''),[busyItems,setBusyItems]=useState<Record<string,boolean>>({}),[removed,setRemoved]=useState<{doc:PDFDocument;index:number}|null>(null);
 const input=useRef<HTMLInputElement>(null),request=useRef<AbortController|null>(null),active=useRef(true),dragged=useRef<string|null>(null);
 useEffect(()=>{active.current=true;return()=>{active.current=false;request.current?.abort();busyChange.current?.(false);};},[]);
 useEffect(()=>{busyChange.current?.(pending.length>0||Object.values(busyItems).some(Boolean));},[pending,busyItems]);
 const commit=(v:PDFCollection)=>{latest.current=v;change.current(v);};
 const edit=(id:string,patch:Partial<PDFDocument>)=>commit({...latest.current,documents:latest.current.documents.map(d=>d.id===id?{...d,...patch}:d)});
 const move=(id:string,target:number)=>{const docs=[...latest.current.documents],index=docs.findIndex(d=>d.id===id);if(index<0||target<0||target>=docs.length)return;docs.splice(target,0,docs.splice(index,1)[0]);commit({...latest.current,documents:docs});};
 async function run(queue:Pending[]){
  setUploading(true);const controller=new AbortController();request.current=controller;
  for(const item of queue){
   if(!active.current||controller.signal.aborted)break;
   setPending(rows=>rows.map(r=>r.id===item.id?{...r,state:'uploading',error:undefined}:r));
   try{
    const source=await uploadPDF(item.file,controller.signal);if(!active.current||controller.signal.aborted)break;
    const document:PDFDocument={id:item.id,enabled:true,title:item.file.name.replace(/\.pdf$/i,'').slice(0,120)||p.document,description:'',button:'',source};
    const documents=[...latest.current.documents,document];
    if(!withinPDFCollectionCapacity(documents.length,pdfUploadedBytes(documents)))throw new Error('collectionLimit');
    commit({...latest.current,documents});setPending(rows=>rows.filter(r=>r.id!==item.id));
   }catch(e){if(active.current&&!controller.signal.aborted)setPending(rows=>rows.map(r=>r.id===item.id?{...r,state:'failed',error:e instanceof Error&&e.message==='collectionLimit'?t.tooMany:e instanceof PDFUploadError?e.code==='limit'?p.limit:e.code==='invalid'?p.fileInvalid:p.uploadError:p.uploadError}:r));}
  }
  if(active.current)setUploading(false);
 }
 function addFiles(files:File[]){
  setError('');if(!withinPDFCollectionCapacity(value.documents.length+pending.length+files.length,pdfUploadedBytes(value.documents)+pending.reduce((n,r)=>n+r.file.size,0)+files.reduce((n,f)=>n+f.size,0))){setError(t.tooMany);return;}
  const rows=files.map(file=>({id:crypto.randomUUID(),file,state:'queued' as const}));setPending(old=>[...old,...rows]);void run(rows);
 }
 const full=!withinPDFCollectionCapacity(value.documents.length+pending.length+1,0);
 return <div className="pdf-content-editor pdf-collection-editor">
  <PDFDocumentFields value={value} onChange={patch=>commit({...latest.current,...patch})} locale={locale} id="pdf-collection" titleLabel={t.title}/>
  <label className="library-field" htmlFor="pdf-start-view">{t.start}<Select id="pdf-start-view" value={value.startView} onChange={e=>commit({...latest.current,startView:e.target.value as PDFCollection['startView']})}><option value="list">{t.list}</option><option value="presentation">{t.presentation}</option></Select></label>
  <div className="pdf-collection-heading"><h3>{t.files} <span>{value.documents.length}/{PDF_MAX_DOCUMENTS}</span></h3><p className="field-help">{t.limit}</p></div>
  <div className="pdf-collection-actions"><input ref={input} id="pdf-files" type="file" multiple accept="application/pdf,.pdf" hidden disabled={uploading||full} onChange={e=>{addFiles(Array.from(e.target.files??[]));e.target.value='';}}/>
   <button className="library-secondary" type="button" disabled={uploading||full} onClick={()=>input.current?.click()}><Upload size={16}/>{t.bulk}</button>
   <button className="library-secondary" type="button" disabled={uploading||full} onClick={()=>commit({...latest.current,documents:[...latest.current.documents,{id:crypto.randomUUID(),enabled:true,title:'',description:'',button:'',source:{type:'url',url:''}}]})}><Plus size={16}/>{t.add}</button>
  </div>
  {error&&<p role="alert" className="field-error">{error}</p>}
  {!value.documents.length&&!pending.length&&<p className="field-help">{t.empty}</p>}
  {pending.map(row=><div className="pdf-pending-upload" key={row.id} role="status"><strong>{row.file.name}</strong><span>{row.state==='uploading'?p.uploading:row.state==='queued'?t.queued:row.error}</span>{row.state==='failed'&&<div className="pdf-collection-actions"><button type="button" className="library-secondary" disabled={uploading} onClick={()=>void run([row])}>{t.retry}</button><button type="button" className="library-secondary" disabled={uploading} onClick={()=>setPending(rows=>rows.filter(r=>r.id!==row.id))}>{t.removePending}</button></div>}</div>)}
  {!value.documents.some(d=>d.enabled)&&value.documents.length>0&&<p className="field-error" role="alert">{t.atLeastOne}</p>}
  {value.documents.map((d,i)=>{
   let ready=true;try{validatePDFDocument(d);}catch{ready=false;}
   return <div className="pdf-document-editor" data-document-id={d.id} key={d.id} onDragOver={e=>{if(dragged.current)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(dragged.current)move(dragged.current,i);dragged.current=null;}}>
    <div className="pdf-document-toolbar"><span draggable onDragStart={()=>{dragged.current=d.id;}} onDragEnd={()=>{dragged.current=null;}} title={t.drag}><GripVertical size={18}/></span><span>{t.counter} {i+1}</span><div className="pdf-collection-actions">
     <button className="library-secondary" type="button" aria-label={t.up} disabled={i===0} onClick={()=>move(d.id,i-1)}><ArrowUp size={16}/></button><button className="library-secondary" type="button" aria-label={t.down} disabled={i===value.documents.length-1} onClick={()=>move(d.id,i+1)}><ArrowDown size={16}/></button><button className="library-secondary" type="button" aria-label={t.remove} onClick={()=>{setRemoved({doc:d,index:i});commit({...latest.current,documents:latest.current.documents.filter(item=>item.id!==d.id)});}}><Trash2 size={16}/></button>
    </div></div>
    <details open={!ready}><summary><strong>{d.title||p.document}</strong><small>{!d.enabled?t.hidden:ready?t.ready:t.incomplete}</small></summary><div className="pdf-document-editor-body">
     <SettingsToggle label={t.visible} checked={d.enabled} onChange={enabled=>edit(d.id,{enabled})}/>
     <PDFSourceEditor value={d.source} locale={locale} id={`pdf-${d.id}`} onChange={(source,title)=>edit(d.id,{source,...(!latest.current.documents.find(item=>item.id===d.id)?.title&&title?{title}:{})})} onBusyChange={busy=>setBusyItems(rows=>rows[d.id]===busy?rows:{...rows,[d.id]:busy})}/>
     <PDFDocumentFields value={d} onChange={patch=>edit(d.id,patch)} locale={locale} id={`pdf-${d.id}`}/>
     <ImageUploadField id={`pdf-cover-${d.id}`} label={t.itemCover} value={d.cover} locale={locale} onChange={cover=>{const documents=latest.current.documents.map(item=>{if(item.id!==d.id)return item;const {cover:old,...next}=item;return {...next,...(cover?{cover}:{})};});commit({...latest.current,documents});}}/>
    </div></details>
   </div>;
  })}
  {removed&&<button className="library-secondary" type="button" disabled={full} onClick={()=>{const documents=[...latest.current.documents];documents.splice(Math.min(removed.index,documents.length),0,removed.doc);commit({...latest.current,documents});setRemoved(null);}}>{t.undo}: {removed.doc.title||p.document}</button>}
  {!withinPDFCollectionCapacity(value.documents.length,pdfUploadedBytes(value.documents))&&<p className="field-error" role="alert">{t.tooMany}</p>}
  <p className="field-help">{t.savedHint}</p>
 </div>;
}

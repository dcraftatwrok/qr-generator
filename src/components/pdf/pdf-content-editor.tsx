"use client";
import {useRef,useState} from 'react';
import {PDFSourceEditor} from './pdf-source-editor';
import {PDFDocumentFields} from './pdf-document-fields';
import {PDFCollectionEditor} from './pdf-collection-editor';
import type {PDFPageConfig,PDFDocument} from '@/domain/pdf-page';
import {pdfMessages} from '@/i18n/pdf-messages';
import {pdfCollectionMessages} from '@/i18n/pdf-collection-messages';
import type {Locale} from '@/i18n/messages';
export function PDFContentEditor({value,onChange,locale,onBusyChange}:{value:PDFPageConfig;onChange:(value:PDFPageConfig)=>void;locale:Locale;onBusyChange?:(busy:boolean)=>void}){
 const latest=useRef(value);latest.current=value;const [busy,setBusy]=useState(false),t=pdfMessages[locale],c=pdfCollectionMessages[locale];
 if(value.schemaVersion===2)return <PDFCollectionEditor value={value} onChange={onChange} locale={locale} onBusyChange={onBusyChange}/>;
 return <div className="pdf-content-editor">
  <PDFSourceEditor value={value.source} locale={locale} onBusyChange={busy=>{setBusy(busy);onBusyChange?.(busy);}} onChange={(source,title)=>{const current=latest.current;if(current.schemaVersion!==2)onChange({...current,source,title:current.title||title||''});}}/>
  <PDFDocumentFields value={value} onChange={patch=>onChange({...value,...patch})} locale={locale}/>
  <p className="field-help">{t.pageHint}</p>
  <button type="button" className="library-secondary pdf-convert-collection" disabled={busy} onClick={()=>{
   const {source,...base}=value,documents:PDFDocument[]=[];
   if(source.type==='upload'||source.url.trim()||value.title)documents.push({id:crypto.randomUUID(),enabled:true,title:value.title,description:value.description,button:value.button,source,...(value.cover?{cover:value.cover}:{})});
   onChange({...base,title:value.title||c.defaultTitle,schemaVersion:2,startView:'list',documents});
  }}>{c.convert}</button>
 </div>;
}

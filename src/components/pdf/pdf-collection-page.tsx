"use client";
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {PDFDocumentPage} from './pdf-document-page';
import {pdfAppearance} from './pdf-appearance';
import {Select} from '../ui/select';
import {pdfDocumentPage,pdfOverviewPage,type PDFCollection} from '@/domain/pdf-page';
import {pdfCollectionMessages} from '@/i18n/pdf-collection-messages';
import {pdfMessages} from '@/i18n/pdf-messages';
import type {Locale} from '@/i18n/messages';
export type PDFDocumentLinks=Record<string,{href?:string;cover?:string}>;
export function PDFCollectionPage({config,locale,preview=false,links={},coverImageSrc,initialDocument}:{config:PDFCollection;locale:Locale;preview?:boolean;links?:PDFDocumentLinks;coverImageSrc?:string;initialDocument?:string}){
 const t=pdfCollectionMessages[locale],p=pdfMessages[locale],documents=config.documents.filter(d=>d.enabled),first=documents[0];
 const initial=()=>initialDocument??(config.startView==='presentation'||documents.length===1?first?.id??'list':'list');
 const [selected,setSelected]=useState(initial),root=useRef<HTMLDivElement>(null),focus=useRef(false),listScroll=useRef(0);
 const index=documents.findIndex(d=>d.id===selected),document=documents[index];
 useEffect(()=>{if(preview)setSelected(config.startView==='presentation'||documents.length===1?first?.id??'list':'list');},[config.startView,preview]);
 useEffect(()=>{if(preview)return;const pop=()=>{focus.current=true;setSelected(new URL(window.location.href).searchParams.get('doc')??initial());};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[preview,config.startView,first?.id]);
 useEffect(()=>{if(!focus.current)return;focus.current=false;const heading=root.current?.querySelector<HTMLElement>('h2,h3');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});if(preview)root.current?.closest('.phone-content')?.scrollTo({top:0});else window.scrollTo({top:selected==='list'?listScroll.current:0,behavior:'instant'});},[selected,preview]);
 function navigate(id:string){if(!preview){if(selected==='list')listScroll.current=window.scrollY;const url=new URL(window.location.href);url.searchParams.set('doc',id);window.history.pushState(null,'',url);}focus.current=true;setSelected(id);}
 function click(e:MouseEvent<HTMLButtonElement>,id:string){e.preventDefault();navigate(id);}
 const open=(id:string,label:string)=>preview?<span className="pdf-open-document" aria-hidden="true">{label} ↗</span>:links[id]?.href?<a className="pdf-open-document" href={links[id].href} rel="noreferrer">{label}<span aria-hidden="true">↗</span></a>:null;
 const actionLabel=(d:typeof first)=>d.button||config.button||(d.source.type==='upload'?t.download:p.open);
 let content;
 if(!first)content=<div className="pdf-collection-empty"><h2>{config.title||t.defaultTitle}</h2><p>{t.empty}</p></div>;
 else if(selected==='list'){
  const overview=pdfOverviewPage(config);
  content=<PDFDocumentPage layout="collection" config={overview} locale={locale} preview={preview} coverImageSrc={coverImageSrc} footer={<div className="pdf-document-list">{documents.map(d=><section key={d.id} className="pdf-document-card">
   <div className="pdf-document-card-heading">{d.cover&&(links[d.id]?.cover||preview)?<img src={links[d.id]?.cover??`/api/library/welcome-assets/${d.cover.id}`} alt=""/>:<span className="pdf-file-badge">PDF</span>}<div><h3>{d.title||p.document}</h3><small>{d.source.type==='upload'?`${(d.source.size/1024/1024).toFixed(1)} MB`:'PDF'}</small></div></div>
   {d.description&&<p>{d.description}</p>}<div className="pdf-document-card-actions"><button type="button" onClick={e=>click(e,d.id)}>{t.details}</button>{open(d.id,actionLabel(d))}</div>
  </section>)}</div>}/>;
 }else if(document){
  content=<>{documents.length>1&&<nav className="pdf-collection-nav" aria-label={t.files}><button type="button" onClick={e=>click(e,'list')}>← {t.all}</button><span aria-live="polite">{t.counter} {index+1} {t.of} {documents.length}</span></nav>}
   <PDFDocumentPage config={{...pdfDocumentPage(config,document),button:actionLabel(document)}} locale={locale} preview={preview} href={links[document.id]?.href} coverImageSrc={links[document.id]?.cover}/>
   {documents.length>1&&<nav className="pdf-collection-nav" aria-label={t.presentation}><button type="button" disabled={index===0} onClick={e=>click(e,documents[index-1].id)}>← {t.previous}</button><button type="button" disabled={index===documents.length-1} onClick={e=>click(e,documents[index+1].id)}>{t.next} →</button></nav>}</>;
 }else content=<div className="pdf-collection-empty"><h2>{t.unavailable}</h2><button type="button" onClick={e=>click(e,'list')}>{t.all}</button></div>;
 return <div ref={root} className="pdf-collection-page" data-count={documents.length} style={pdfAppearance(config).style} data-view={selected==='list'?'list':'document'}>
  {preview&&<label className="pdf-collection-preview-picker">{t.preview}<Select aria-label={t.preview} value={selected==='list'||document?selected:'list'} onChange={e=>navigate(e.target.value)}><option value="list">{t.list}</option>{documents.map((d,i)=><option key={d.id} value={d.id}>{i+1}. {d.title||p.document}</option>)}</Select></label>}
  {content}
 </div>;
}

'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {X} from 'lucide-react';
import type {QRLogo} from '@/domain/qr-decoration';
import type {SavedLogo} from '@/domain/logo-library';
import {logoName} from '@/domain/logo-library';
import {libraryFetch} from '@/infrastructure/library/client';
import {logoLibraryMessages} from '@/i18n/logo-library-messages';
import type {Locale} from '@/i18n/messages';
import {LibraryDialog} from './library-dialog';
export function MyLogoLibrary({locale,logo,onLogo,renderOptions,children}:{locale:Locale;logo?:QRLogo;onLogo:(logo:QRLogo)=>void;renderOptions:(savedOptions:ReactNode)=>ReactNode;children:ReactNode}){
 const t=logoLibraryMessages[locale];
 const [logos,setLogos]=useState<SavedLogo[]>([]),[name,setName]=useState(''),[busy,setBusy]=useState('load'),[error,setError]=useState(''),[notice,setNotice]=useState(''),[removing,setRemoving]=useState<SavedLogo|null>(null);
 const generation=useRef(0),cancel=useRef<HTMLButtonElement>(null);
 const message=(code:string)=>code==='unauthorized'?t.unauthorized:code==='limit'?t.limit:code==='invalid'?t.invalid:t.unavailable;
 async function load(){const id=++generation.current;setBusy('load');setError('');try{const result=await libraryFetch<{logos:SavedLogo[]}>('/logos');if(id===generation.current)setLogos(result.logos);}catch(e){if(id===generation.current){setLogos([]);setError((e as {code?:string}).code??'unavailable');}}finally{if(id===generation.current)setBusy('');}}
 useEffect(()=>{void load();return()=>{generation.current++;};},[]);
 async function save(){
  if(busy||logo?.type!=='upload')return;
  try{logoName(name);}catch{setError('invalid');return;}
  const id=++generation.current;setBusy('save');setError('');setNotice('');
  try{const saved=await libraryFetch<SavedLogo>('/logos','POST',{name,logo});if(id===generation.current){setLogos(old=>[saved,...old]);setName('');setNotice('saved');}}
  catch(e){if(id===generation.current)setError((e as {code?:string}).code??'unavailable');}
  finally{if(id===generation.current)setBusy('');}
 }
 async function remove(){
  if(busy||!removing)return;const id=++generation.current,target=removing;setBusy('delete');setError('');setNotice('');
  try{await libraryFetch(`/logos/${target.id}`,'DELETE',{});if(id===generation.current){setLogos(old=>old.filter(x=>x.id!==target.id));setRemoving(null);setNotice('deleted');}}
  catch(e){if(id===generation.current)setError((e as {code?:string}).code??'unavailable');}
  finally{if(id===generation.current)setBusy('');}
 }
 return <>
  {renderOptions(logos.map(item=><div className="my-logo-item" key={item.id}>
   <button type="button" className="my-logo-select" aria-label={item.name} aria-pressed={logo?.type==='upload'&&logo.data===item.logo.data} onClick={()=>onLogo({...item.logo})}><img src={item.logo.data} alt=""/><span>{item.name}</span></button>
   <button type="button" className="my-logo-remove" disabled={!!busy} aria-label={`${t.remove}: ${item.name}`} title={`${t.remove}: ${item.name}`} onClick={()=>{setError('');setRemoving(item);}}><X size={19} aria-hidden="true"/></button>
  </div>))}
  {children}
  <section className="my-logo-library" aria-labelledby="my-logo-heading">
  <h3 id="my-logo-heading">{t.title}</h3><p className="field-help">{t.help}</p>
  {logo?.type==='upload'&&<div className="my-logo-save"><label className="library-field" htmlFor="my-logo-name">{t.name}<input id="my-logo-name" maxLength={80} value={name} disabled={!!busy} onChange={e=>setName(e.target.value)}/></label><button type="button" className="library-secondary" disabled={!!busy||!name.trim()} onClick={save}>{busy==='save'?t.working:t.save}</button></div>}
  {busy==='load'?<p role="status">{t.loading}</p>:logos.length===0&&!error?<p className="field-help">{t.empty}</p>:null}
  {error&&!removing&&<p role="alert" className="field-error">{message(error)}</p>}
  {notice&&<p role="status" className="field-help">{notice==='saved'?t.saved:t.deleted}</p>}
  <button type="button" className="library-secondary" disabled={!!busy} onClick={load}>{t.refresh}</button>
  {removing&&<LibraryDialog title={`${t.remove}: ${removing.name}`} closeLabel={t.cancel} onClose={()=>setRemoving(null)} dismissible={!busy} initialFocusRef={cancel}><p>{t.confirm}</p>{error&&<p role="alert" className="field-error">{message(error)}</p>}<div className="my-logo-dialog-actions"><button ref={cancel} type="button" className="library-secondary" disabled={!!busy} onClick={()=>setRemoving(null)}>{t.cancel}</button><button type="button" className="library-primary" disabled={!!busy} onClick={remove}>{t.remove}</button></div></LibraryDialog>}
 </section></>;
}

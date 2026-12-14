"use client";
import { useDocumentMetadata } from "./hooks/use-document-metadata";
import { Select } from "./ui/select";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NewQRLink } from "./new-qr-link";
import { Copy, Download, Edit3, Folder, FolderPlus, Heart, LayoutGrid, LoaderCircle, MessageSquare, MoreVertical, Plus, Printer, Search, Tag, Trash2, RefreshCw, ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { LibraryPage, SavedQR } from "@/domain/qr-library";
import { contentKinds } from "@/domain/qr-content";
import type { Locale } from "@/i18n/messages";
import { libraryMessages, libraryError } from "@/i18n/library-messages";
import { contentMessages } from "@/i18n/content-messages";
import { createLibraryFolder, libraryFetch } from "@/infrastructure/library/client";
import { downloadSavedQR } from "@/infrastructure/library/artwork";
import { WorkspaceShell } from "./workspace-shell";
import { LibraryDialog } from "./library-dialog";
import { SavedQRImage } from "./saved-qr-image";
import { CreateFolderDialog } from "./folders/create-folder-dialog";
import { FolderPicker } from "./folders/folder-picker";
import { folderOptions } from "./folders/folder-options";
type Action = 'note'|'tags'|'move'|'remove'|'download';
export function QRLibraryScreen({initialLocale,savedId}:{initialLocale:Locale;savedId?:string}){
  const [locale,setLocale]=useState(initialLocale),t=libraryMessages[locale],ct=contentMessages[locale];
  const [data,setData]=useState<LibraryPage>({items:[],total:0,folders:[]});
  const [search,setSearch]=useState(''),[kind,setKind]=useState(''),[folder,setFolder]=useState(''),[favorite,setFavorite]=useState(false),[sort,setSort]=useState('newest'),[page,setPage]=useState(1),[revision,setRevision]=useState(0);
  const [initialized,setInitialized]=useState(false);
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[menu,setMenu]=useState<string|null>(null);
  const [menuPlacement,setMenuPlacement]=useState({up:false,height:480});
  const [dialog,setDialog]=useState<{action:Action;item?:SavedQR}|null>(null),[value,setValue]=useState(''),[dialogError,setDialogError]=useState('');
  const [newFolderOpen,setNewFolderOpen]=useState(false);
  const menuRef=useRef<HTMLDivElement>(null), opener=useRef<HTMLButtonElement|null>(null);
  useDocumentMetadata(locale, `${t.title} — QR Studio`);
  useEffect(()=>{let live=true;setLoading(true);setError('');const timer=setTimeout(()=>{
    const query=new URLSearchParams({search,kind,folder,favorite:String(favorite),sort,page:String(page)});
    libraryFetch<LibraryPage>(`?${query}`).then(result=>{if(live){setInitialized(true);setData(result);if(!result.items.length&&page>1)setPage(Math.max(1,Math.ceil(result.total/10)));}}).catch(e=>{if(live)setError(e.code??'unavailable');}).finally(()=>{if(live)setLoading(false);});
  },200);return()=>{live=false;clearTimeout(timer);};},[search,kind,folder,favorite,sort,page,revision]);
  useEffect(()=>{if(!menu)return;menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();const close=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node)&&e.target!==opener.current&&!opener.current?.contains(e.target as Node))setMenu(null);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[menu]);
  function closeMenu(){setMenu(null);opener.current?.focus();}
  function open(action:Action,item?:SavedQR){closeMenu();setDialogError('');setValue(action==='note'?item?.note??'':action==='tags'?item?.tags.join(', ')??'':action==='move'?item?.folderId??'':'');setDialog({action,item});}
  async function quick(item:SavedQR,action:'favorite'|'duplicate'){
    closeMenu();setBusy(true);setError('');try{
      if(action==='favorite')await libraryFetch(`/${item.id}`,'PATCH',{version:item.version,favorite:!item.favorite});
      else await libraryFetch(`/${item.id}`,'POST',{action:'duplicate',name:Array.from(item.name).slice(0,120-Array.from(t.copySuffix).length).join('')+t.copySuffix});
      setRevision(n=>n+1);
    }catch(e){setError((e as {code?:string}).code??'unavailable');}finally{setBusy(false);}
  }
  async function submit(format?:'png'|'svg'){
    if(!dialog||busy)return;setBusy(true);setDialogError('');const {action,item}=dialog;
    try{
      if(item){
        if(action==='download'&&format){const fresh=await libraryFetch<SavedQR>(`/${item.id}`);await downloadSavedQR(fresh.config,item.id,format);}
        else if(action==='remove')await libraryFetch(`/${item.id}`,'DELETE',{version:item.version});
        else await libraryFetch(`/${item.id}`,'PATCH',{version:item.version,...(action==='note'?{note:value}:action==='tags'?{tags:value.split(',').map(t=>t.trim()).filter(Boolean)}:{folderId:value||null})});
      }
      setDialog(null);if(action!=='download')setRevision(n=>n+1);
    }catch(e){setDialogError((e as {code?:string}).code??'unavailable');}finally{setBusy(false);}
  }
  const date=(value:string)=>new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(value));
  return <WorkspaceShell enabled active="library" locale={locale} onLocale={setLocale}><main className="library-main">
    <div className="library-title"><div><span className="library-eyebrow">QR STUDIO / COLLECTION</span><h1>{t.title}</h1><p>{t.subtitle}</p></div><NewQRLink className="library-primary" locale={locale}><Plus size={18}/>{t.create}</NewQRLink></div>
    {savedId && <p role="status" className="qr-properties-notice">{t.saved}</p>}
    <section className="library-folders" aria-label={t.folders}><div className="library-section-heading"><h2><Folder size={18}/>{t.folders}</h2><button className="library-text-button" disabled={!initialized || !!error} onClick={()=>setNewFolderOpen(true)}><FolderPlus size={17}/>{t.newFolder}</button></div><div className="folder-list">
      <button className={!folder?'active':''} onClick={()=>{setFolder('');setPage(1);}} aria-pressed={!folder}>{t.all}</button>
      <button className={folder==='none'?'active':''} onClick={()=>{setFolder('none');setPage(1);}} aria-pressed={folder==='none'}>{t.noFolder}</button>
      {folderOptions(data.folders).map(f=><button key={f.id} className={folder===f.id?'active':''} onClick={()=>{setFolder(f.id);setPage(1);}} aria-pressed={folder===f.id}><Folder size={15}/>{f.label}</button>)}
    </div></section>
    <section className="library-collection" aria-label={t.title} aria-busy={loading||busy}>
      <div className="library-tabs"><button aria-pressed={!favorite} className={!favorite?'active':''} onClick={()=>{setFavorite(false);setPage(1);}}><LayoutGrid size={16}/>{t.all}</button><button aria-pressed={favorite} className={favorite?'active':''} onClick={()=>{setFavorite(true);setPage(1);}}><Heart size={16}/>{t.favorites}</button><span className="library-count">{data.total} {t.total}</span></div>
      <div className="library-toolbar"><label className="library-search"><Search size={17}/><input aria-label={t.search} placeholder={t.search} value={search} maxLength={120} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label><Select variant="compact" aria-label={t.type} value={kind} onChange={e=>{setKind(e.target.value);setPage(1);}}><option value="">{t.allTypes}</option>{contentKinds.map(k=><option value={k} key={k}>{ct.labels[k]}</option>)}</Select><Select variant="compact" aria-label={t.sort} value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="newest">{t.newest}</option><option value="oldest">{t.oldest}</option><option value="name">{t.byName}</option></Select></div>
      {error&&<div className="library-error" role="alert">{libraryError(locale,error)} <button onClick={()=>setRevision(n=>n+1)}><RefreshCw size={15}/>{t.retry}</button>{error==='unauthorized'&&<Link href={`/login?lang=${locale}`}>{t.unauthorized}</Link>}</div>}
      {loading?<div className="library-empty" role="status"><LoaderCircle className="type-loading" size={25}/><p>{t.loading}</p></div>:!error&&!data.items.length?<div className="library-empty"><span className="library-empty-icon"><LayoutGrid size={30}/></span><h2>{t.empty}</h2><p>{t.emptyHint}</p><NewQRLink locale={locale} className="library-primary"><Plus size={17}/>{t.create}</NewQRLink></div>:!error&&<>
        <div className="qr-list-head" aria-hidden="true"><span>{t.name}</span><span>{t.type}</span><span>{t.created}</span><span>{t.updated}</span><span/></div>
        <ul className="qr-list">{data.items.map(item=><li className="qr-list-row" key={item.id} data-saved={item.id===savedId || undefined} data-testid="saved-qr-row">
          <div className="qr-list-identity"><Link className="qr-list-thumbnail" href={`/my-qr/${item.id}/edit?lang=${locale}`} aria-label={`${t.open}: ${item.name}`}><SavedQRImage config={item.config} label={item.name}/></Link><div><Link className="qr-list-name" href={`/my-qr/${item.id}/edit?lang=${locale}`}>{item.name}</Link><div className="qr-list-meta"><span>{item.config.mode==="dynamic"||item.config.redirect?"Dynamic QR":"Static QR"}</span>{item.favorite&&<Heart size={13} fill="currentColor" aria-label={t.favorites}/>}</div>{item.tags.length>0&&<div className="qr-list-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}</div></div>
          <span className="qr-kind-badge">{ct.labels[item.config.kind]}</span><time dateTime={item.createdAt}><small>{t.created}</small>{date(item.createdAt)}</time><time dateTime={item.updatedAt}><small>{t.updated}</small>{date(item.updatedAt)}</time>
          <div className="qr-row-actions"><button className="shell-icon-button" aria-label={`${t.actions}: ${item.name}`} aria-haspopup="menu" aria-expanded={menu===item.id} disabled={busy} onClick={e=>{opener.current=e.currentTarget;const rect=e.currentTarget.getBoundingClientRect(),below=window.innerHeight-rect.bottom;const up=below<470&&rect.top>below;setMenuPlacement({up,height:Math.max(150,(up?rect.top:below)-16)});setMenu(menu===item.id?null:item.id);}}><MoreVertical size={20}/></button>
          {menu===item.id&&<div className={`qr-action-menu${menuPlacement.up?" opens-up":""}`} style={{maxHeight:menuPlacement.height}} role="menu" aria-label={t.actions} ref={menuRef} onKeyDown={e=>{if(e.key==='Tab'){setMenu(null);}else if(e.key==='Escape'){e.preventDefault();closeMenu();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=Array.from(menuRef.current!.querySelectorAll<HTMLElement>('[role="menuitem"]'));const index=items.indexOf(document.activeElement as HTMLElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}}}>
            <button role="menuitem" onClick={()=>open('download',item)}><Download size={17}/>{t.download}</button>
            <Link role="menuitem" href={`/my-qr/${item.id}/edit?lang=${locale}`}><Edit3 size={17}/>{t.edit}</Link>
            <Link role="menuitem" href={`/my-qr/${item.id}/edit?lang=${locale}&focus=type`}><ArrowLeftRight size={17}/>{t.changeType}</Link>
            <Link role="menuitem" href={`/my-qr/${item.id}/print?lang=${locale}`}><Printer size={17}/>{t.print}</Link>
            <button role="menuitem" onClick={()=>open('note',item)}><MessageSquare size={17}/>{t.note}</button>
            <button role="menuitem" onClick={()=>open('tags',item)}><Tag size={17}/>{t.tags}</button>
            <button role="menuitem" onClick={()=>open('move',item)}><Folder size={17}/>{t.move}</button>
            <button role="menuitem" onClick={()=>quick(item,'favorite')}><Heart size={17}/>{item.favorite?t.unfavorite:t.favorite}</button>
            <button role="menuitem" onClick={()=>quick(item,'duplicate')}><Copy size={17}/>{t.duplicate}</button>
            <button role="menuitem" className="danger" onClick={()=>open('remove',item)}><Trash2 size={17}/>{t.remove}</button>
          </div>}</div>
        </li>)}</ul>
      </>}
      <div className="library-pagination"><span>{t.page} {page} / {Math.max(1,Math.ceil(data.total/10))}</span><button className="shell-icon-button" disabled={page<=1||loading} aria-label={t.previous} onClick={()=>setPage(n=>n-1)}><ChevronLeft size={18}/></button><button className="shell-icon-button" disabled={page*10>=data.total||loading} aria-label={t.next} onClick={()=>setPage(n=>n+1)}><ChevronRight size={18}/></button></div>
    </section>
    {newFolderOpen&&<CreateFolderDialog locale={locale} folders={data.folders} supportsHierarchy={!!data.supportsHierarchy} initialParentId={folder==='none'?'':folder} onCreate={createLibraryFolder} onClose={()=>setNewFolderOpen(false)} onCreated={created=>{setData(previous=>({...previous,folders:[...previous.folders.filter(f=>f.id!==created.id),created]}));setFolder(created.id);setPage(1);setRevision(n=>n+1);setNewFolderOpen(false);}}/>}
    {dialog&&<LibraryDialog title={t[dialog.action]} closeLabel={t.close} dismissible={!busy} onClose={()=>setDialog(null)}><form onSubmit={e=>{e.preventDefault();void submit();}}>
      {dialog.item&&<p className="library-dialog-item">{dialog.item.name}</p>}
      {dialog.action==='remove'?<p>{t.deleteHint}</p>:dialog.action==='download'?<div className="library-download-options"><button type="button" className="library-primary" disabled={busy} onClick={()=>submit('png')}><Download size={18}/>PNG</button><button type="button" className="library-secondary" disabled={busy} onClick={()=>submit('svg')}><Download size={18}/>SVG</button></div>:<label className="library-field">{dialog.action==='move'?t.folder:t[dialog.action]}
      {dialog.action==='note'?<textarea rows={5} maxLength={2000} value={value} onChange={e=>setValue(e.target.value)}/>:dialog.action==='move'?<FolderPicker locale={locale} folders={data.folders} value={value} onChange={setValue}/>:<input maxLength={340} value={value} onChange={e=>setValue(e.target.value)}/>}
      {dialog.action==='tags'&&<small>{t.tagsHelp}</small>}</label>}
      {dialogError&&<p role="alert" className="library-error">{libraryError(locale,dialogError)}</p>}
      {busy&&<p role="status">{t.busy}</p>}
      <div className="library-dialog-footer"><button type="button" className="library-secondary" disabled={busy} onClick={()=>setDialog(null)}>{t.cancel}</button>{dialog.action!=='download'&&<button type="submit" className={dialog.action==='remove'?'library-danger':'library-primary'} disabled={busy}>{dialog.action==='remove'?t.remove:t.confirm}</button>}</div>
    </form></LibraryDialog>}
  </main></WorkspaceShell>;
}

'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ImagePlus,QrCode,Ban,Upload,Trash2} from 'lucide-react';
import {MyLogoLibrary} from './my-logo-library';
import {logoLibraryMessages} from '@/i18n/logo-library-messages';
import {SettingsSection} from './ui/settings-section';
import {qrShapes,logoPresets,type QRLogo,type QRShape} from '@/domain/qr-decoration';
import {modulePath,presetArt} from '@/presentation/qr-decoration-art';
import {prepareQRLogo} from '@/infrastructure/qr-logo';
import {qrDecorationMessages} from '@/i18n/qr-decoration-messages';
import type {Locale} from '@/i18n/messages';
const sample=['110101','101110','011010','110111','101101','011010'];
export function QRDecorationPicker({locale,member=false,shape,onShape,logo,onLogo,onBusy}:{locale:Locale;member?:boolean;shape:QRShape;onShape:(shape:QRShape)=>void;logo?:QRLogo;onLogo:(logo:QRLogo|undefined)=>void;onBusy:(busy:boolean)=>void}){
 const t=qrDecorationMessages[locale],input=useRef<HTMLInputElement>(null),request=useRef(0),callback=useRef(onLogo),busyCallback=useRef(onBusy);
 callback.current=onLogo;busyCallback.current=onBusy;
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 useEffect(()=>()=>{request.current++;busyCallback.current(false);},[]);
 function select(value:QRLogo|undefined){request.current++;setBusy(false);busyCallback.current(false);setError(false);onLogo(value);}
 async function upload(file:File){const id=++request.current;setBusy(true);busyCallback.current(true);setError(false);try{const image=await prepareQRLogo(file);if(id===request.current)callback.current(image);}catch{if(id===request.current)setError(true);}finally{if(id===request.current){setBusy(false);busyCallback.current(false);}if(input.current)input.current.value='';}}
 const renderOptions=(savedOptions?:ReactNode)=><div className="qr-decoration-options logo-options" role="group" aria-label={t.logo}>
    <button type="button" aria-label={t.none} aria-pressed={!logo} onClick={()=>select(undefined)}><Ban size={42}/></button>
    {logoPresets.map(id=>{const a=presetArt[id];return <button type="button" key={id} data-testid={`logo-${id}`} title={t.presets[id]} aria-label={t.presets[id]} aria-pressed={logo?.type==='preset'&&logo.id===id} onClick={()=>select({type:'preset',id})}><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill={a.color}/>{a.path?<path d={a.path} transform="translate(7 7) scale(.75)" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>:<text x="16" y="17" dominantBaseline="middle" textAnchor="middle" fill="white" fontFamily="Arial,sans-serif" fontWeight="bold" fontSize={id==='scan-me'?5:22}>{a.text}</text>}</svg></button>;})}
    {savedOptions}
   </div>;

 const uploadControls=<>
   <input id="qr-logo-upload" type="file" accept="image/png,image/jpeg" ref={input} hidden onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/>
   <div className="qr-logo-upload">{logo?.type==='upload'&&<img src={logo.data} alt={t.logo}/>}
    <button type="button" className="library-secondary" disabled={busy} onClick={()=>input.current?.click()}><Upload size={20}/>{busy?t.busy:logo?.type==='upload'?t.replace:t.upload}</button>
    {logo&&<button type="button" className="shell-icon-button" aria-label={t.remove} onClick={()=>select(undefined)}><Trash2 size={19}/></button>}
   </div><p className="field-help">{t.hint}</p><p className="field-help">{t.recommendation}</p>{error&&<p role="alert" className="field-error">{t.invalid}</p>}
  </>;
 return <div className="qr-decoration-picker">
  <SettingsSection title={t.logo} description={t.logoHelp} icon={ImagePlus}>
   {member?<MyLogoLibrary locale={locale} logo={logo} onLogo={select} renderOptions={renderOptions}>{uploadControls}</MyLogoLibrary>:<>{renderOptions()}{uploadControls}<p className="field-help">{logoLibraryMessages[locale].guest}</p></>}
  </SettingsSection>
  <SettingsSection title={t.style} description={t.styleHelp} icon={QrCode}>
   <div className="qr-decoration-options" role="group" aria-label={t.style}>{qrShapes.map(id=><button type="button" key={id} data-testid={`shape-${id}`} title={t.shapes[id]} aria-label={t.shapes[id]} aria-pressed={shape===id} onClick={()=>onShape(id)}><svg viewBox="0 0 6 6" aria-hidden="true">{sample.flatMap((row,r)=>Array.from(row,(cell,c)=>cell==='1'?<path key={`${r}-${c}`} d={modulePath(id,r,c)} transform={`translate(${c} ${r}) scale(.92)`} fill="currentColor"/>:null))}</svg><span>{t.shapes[id]}</span></button>)}</div>
   <p className="field-help">{t.scanHint}</p>
  </SettingsSection>
 </div>;
}

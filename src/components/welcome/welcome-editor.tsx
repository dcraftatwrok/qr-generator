"use client";
import { Select } from "../ui/select";
import { ImageUploadField } from "../images/image-upload-field";
import { Image as ImageIcon,Eye } from 'lucide-react';
import { SettingsSection,SettingsToggle } from '../ui/settings-section';
import { defaultWelcomeScreen,welcomeEffects,type WelcomeEffect,type WelcomeScreenConfig } from '@/domain/welcome-screen';
import type { Locale } from '@/i18n/messages';
import { welcomeMessages } from '@/i18n/welcome-messages';
export function WelcomeEditor({value,onChange,onPreview,locale}:{value?:WelcomeScreenConfig;onChange:(v:WelcomeScreenConfig)=>void;onPreview:()=>void;locale:Locale}){
 const t=welcomeMessages[locale],v=value??defaultWelcomeScreen();
 return <SettingsSection title={t.content} description={t.help} icon={ImageIcon}>
  <SettingsToggle label={t.enable} checked={v.enabled} onChange={enabled=>onChange({...v,enabled})}/>
  {v.enabled&&<div className="welcome-editor">
   <ImageUploadField id="welcome-file" label={t.image} value={v.image} locale={locale} onChange={image=>{const {image:old,...next}=v;onChange({...next,...(image?{image}:{})});}}/>
   {!v.image&&<p className="field-help">{t.required}</p>}
   <button type="button" className="welcome-preview-button" disabled={!v.image} onClick={onPreview}><Eye size={16}/>{t.preview}</button>
   <label className="library-field" htmlFor="welcome-effect">{t.effect}<Select id="welcome-effect" value={v.effect??'none'} aria-describedby="welcome-effect-help" onChange={e=>onChange({...v,effect:e.target.value as WelcomeEffect})}>{welcomeEffects.map(effect=><option value={effect} key={effect}>{t[effect]}</option>)}</Select></label>
   <p id="welcome-effect-help" className="field-help">{t.effectHelp}</p>
   <label htmlFor="welcome-seconds" className="welcome-duration-label">{t.seconds}<output htmlFor="welcome-seconds">{v.seconds}</output></label>
   <input id="welcome-seconds" type="range" min="2.5" max="10" step="0.5" value={v.seconds} onChange={e=>onChange({...v,seconds:Number(e.target.value)})}/>
   <div className="welcome-range-labels" aria-hidden="true"><span>2.5</span><span>10</span></div>
  </div>}
 </SettingsSection>;
}

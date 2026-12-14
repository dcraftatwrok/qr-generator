"use client";
import { useEffect,useRef,useState,type ReactNode,type CSSProperties } from 'react';
import type { WelcomeEffect } from '@/domain/welcome-screen';
import type { Locale } from '@/i18n/messages';
import { welcomeMessages } from '@/i18n/welcome-messages';
const FADE_MS=300;
export function WelcomeScreen({imageSrc,seconds,effect='none',locale,active=true,children}:{imageSrc:string;seconds:number;effect?:WelcomeEffect;locale:Locale;active?:boolean;children:ReactNode}){
 const [dismissed,setDismissed]=useState(false),[exiting,setExiting]=useState(false),root=useRef<HTMLDivElement>(null),focusAfter=useRef(false);
 const show=active&&!dismissed,fade=effect==='fade';
 const dismiss=()=>{focusAfter.current=!!root.current?.contains(document.activeElement);setDismissed(true);};
 useEffect(()=>{
  if(!show)return;
  setExiting(false);
  const exitTimer=fade?setTimeout(()=>setExiting(true),seconds*1000-FADE_MS):undefined;
  // Completion uses the original deadline, independent of CSS/animation events or reduced motion.
  const timer=setTimeout(dismiss,seconds*1000);
  return()=>{clearTimeout(timer);clearTimeout(exitTimer);};
 },[show,seconds,fade]);
 useEffect(()=>{if(!show&&focusAfter.current){root.current?.focus();focusAfter.current=false;}},[show]);
 return <div className="welcome-gate" data-effect={effect} ref={root} tabIndex={-1} style={{'--welcome-fade-duration':`${FADE_MS}ms`} as CSSProperties}>
  {fade&&<div className="welcome-content" data-covered={show} inert={show} aria-hidden={show||undefined}>{children}</div>}
  {show?<section className="welcome-screen" data-exiting={exiting} aria-label={welcomeMessages[locale].welcome}>
   <img src={imageSrc} alt={welcomeMessages[locale].welcome} onError={dismiss}/>
   <button type="button" className="welcome-skip" onClick={()=>{focusAfter.current=true;setDismissed(true);}}>{welcomeMessages[locale].skip} →</button>
  </section>:!fade&&children}
  {show&&<noscript><style>{'.welcome-screen,.welcome-content{display:none}'}</style>{children}</noscript>}
 </div>;
}

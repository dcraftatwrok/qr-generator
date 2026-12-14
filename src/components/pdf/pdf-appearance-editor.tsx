"use client";
import { ImageUploadField } from "../images/image-upload-field";
import { Palette, Check } from "lucide-react";
import { SettingsSection, SettingsRow } from "../ui/settings-section";
import { Select } from "../ui/select";
import { ColorField } from "../ui/color-field";
import { PDFDocumentPage } from "./pdf-document-page";
import { pdfAppearance, pdfFontNames, pdfPalettes } from "./pdf-appearance";
import { pdfTemplates,pdfThemes,pdfFonts,pdfOverviewPage,type PDFPageConfig,type PDFAppearance } from "@/domain/pdf-page";
import { pdfMessages } from "@/i18n/pdf-messages";
import type { Locale } from "@/i18n/messages";
export function PDFAppearanceEditor({value,onChange,locale}:{value:PDFPageConfig;onChange:(value:PDFPageConfig)=>void;locale:Locale}){
 const t=pdfMessages[locale],a=value.appearance??{},appearance=pdfAppearance(value),resolved=appearance.values;
 const set=(key:keyof PDFAppearance,next:string)=>{
  const appearance={...a};if(next)Object.assign(appearance,{[key]:next});else delete appearance[key];
  onChange({...value,appearance});
 };
 const color=(key:keyof typeof resolved,label:string)=><ColorField key={key} id={`pdf-${key}`} label={label} value={resolved[key]} onChange={next=>set(key,next)} invalidMessage={t.invalidColor}/>;
 return <SettingsSection title={t.appearance} description={t.appearanceHelp} icon={Palette}>
  <fieldset className="pdf-template-field"><legend>{t.templates}</legend><div className="pdf-template-list">{pdfTemplates.map(template=><button key={template} type="button" className="pdf-template-option" aria-pressed={value.template===template} onClick={()=>onChange({...value,template})} aria-label={t[template]}>
   <span className="pdf-template-thumb" aria-hidden="true"><PDFDocumentPage config={{...pdfOverviewPage(value),template}} locale={locale} preview/></span><span className="pdf-template-name">{t[template]}{value.template===template&&<Check size={16}/>}</span>
  </button>)}</div></fieldset>
  <div className="pdf-cover-editor"><ImageUploadField id="pdf-cover-file" label={t.cover} value={value.cover} locale={locale} onChange={cover=>{const {cover:old,...next}=value;onChange({...next,...(cover?{cover}:{})});}}/><p className="field-help">{t.coverHelp}</p></div>
  <fieldset className="pdf-theme-field"><legend>{t.themes}</legend><div className="pdf-theme-list">{pdfThemes.map(theme=>{
   const selected=value.theme===theme&&!a.primary&&!a.accent;
   return <button key={theme} type="button" className="pdf-theme-option" data-theme={theme} style={{background:"white"}} aria-label={t[theme]} aria-pressed={selected} onClick={()=>{const {primary,accent,...appearance}=a;onChange({...value,theme,appearance});}}><span style={{background:pdfPalettes[theme].primary}}/><span style={{background:pdfPalettes[theme].accent}}/>{selected&&<Check size={16}/>}</button>;
  })}</div></fieldset>
  <fieldset className="pdf-custom-colors"><legend>{t.customColors}</legend><div className="pdf-appearance-pair">{color("primary",t.primaryColor)}{color("accent",t.accentColor)}</div></fieldset>
  <SettingsRow title={t.typography}>
   {(["heading","body"] as const).map(kind=>{
    const fontKey=kind==="heading"?"headingFont":"bodyFont",colorKey=kind==="heading"?"headingColor":"bodyColor";
    return <fieldset className="pdf-typography-group" key={kind}><legend>{kind==="heading"?t.headingStyle:t.bodyStyle}</legend><div className="pdf-appearance-pair">
     <div className="library-field"><label htmlFor={`pdf-${fontKey}`}>{t[fontKey]}</label><Select id={`pdf-${fontKey}`} aria-describedby={`pdf-${fontKey}-sample`} value={a[fontKey]??""} onChange={e=>set(fontKey,e.target.value)}><option value="">{t.templateDefault}</option>{pdfFonts.map(font=><option value={font} key={font}>{pdfFontNames[font]}</option>)}</Select><span className="pdf-font-sample" id={`pdf-${fontKey}-sample`} data-kind={kind} style={appearance.style}><span lang="th">เอกสารสำคัญของคุณ</span><span lang="en">Your story, beautifully shared · 123</span></span></div>
     {color(colorKey,t[colorKey])}
    </div></fieldset>;
   })}<p className="field-help">{t.fontHelp}</p>
  </SettingsRow>
  <SettingsRow title={t.navigation}><div className="pdf-navigation-color">{color("navigationColor",t.navigationColor)}</div></SettingsRow>
  {Object.keys(a).length>0&&<button className="pdf-appearance-reset" type="button" onClick={()=>{const {appearance,...original}=value;onChange(original);}}>{t.resetAppearance}</button>}
 </SettingsSection>;
}

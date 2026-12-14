"use client";
import { QR_PASSWORD_MIN_LENGTH, QR_PASSWORD_MAX_LENGTH } from "@/domain/qr-password";
import { QRURLSettingsEditor } from "./qr-url-settings";
import type { ReactNode } from "react";
import { Clock3, Info, ChartPie, Settings2, Plus, Trash2 } from "lucide-react";
import { SettingsSection, SettingsRow, SettingsToggle } from "./ui/settings-section";
import { Select } from "./ui/select";
import { QRValiditySettings } from "./qr-validity-settings";
import { isLinkKind, type ContentKind } from "@/domain/qr-content";
import { requiresDynamic, type QRProperties, type DestinationRule } from "@/domain/qr-properties";
import type { Locale } from "@/i18n/messages";
import { qrPropertyMessages } from "@/i18n/qr-property-messages";

export function QRPropertyEditor({ locale, kind, value, onChange, contentFields, password, onPassword, hasPassword, domains, dynamicMode, onDynamicMode, publicOrigin, redirect, supportsCustomURL, appearanceFields, folderFields, managedPDF = false, notice, error }: {
 folderFields?: ReactNode; appearanceFields?: ReactNode; managedPDF?: boolean; publicOrigin: string; redirect?: string; supportsCustomURL: boolean | null;
 locale: Locale; kind: ContentKind; value: QRProperties; onChange: (value: QRProperties) => void; contentFields: ReactNode;

 password: string; onPassword: (value: string) => void; hasPassword: boolean; domains: { value: string; label: string }[]; notice?: string; error?: string; dynamicMode: boolean; onDynamicMode: (value:boolean)=>void;
}) {
 const t = qrPropertyMessages[locale], linked = isLinkKind(kind);
 const set = <K extends keyof QRProperties>(key: K, next: QRProperties[K]) => onChange({ ...value, [key]: next });
 const ruleList = (key: "languages" | "countries") => {
  const group = value[key], label = key === "languages" ? t.language : t.country;
  function change(index: number, field: keyof DestinationRule, next: string) { set(key, { ...group, rules: group.rules.map((r,i) => i === index ? {...r,[field]:next} : r) }); }
  return group.enabled && <div className="qr-rule-list"><p className="field-help">{t.fallback}</p>{group.rules.map((rule,index)=><div className="qr-destination-rule" key={index}>
   <label className="library-field">{label}<input aria-label={`${label} ${index+1}`} value={rule.code} maxLength={key === "countries" ? 2 : 16} placeholder={key === "languages" ? "th" : "TH"} onChange={e=>change(index,"code",e.target.value)}/></label>
   <label className="library-field">{t.destination}<input type="url" aria-label={`${label} ${index+1} URL`} value={rule.url} maxLength={800} placeholder="https://example.com/" onChange={e=>change(index,"url",e.target.value)}/></label>
   <button type="button" className="qr-remove-rule" aria-label={`${t.remove} ${label} ${index+1}`} onClick={()=>set(key,{...group,rules:group.rules.filter((_,i)=>i!==index)})}><Trash2 size={16}/></button>
  </div>)}<button type="button" className="qr-add-rule" disabled={group.rules.length>=10} onClick={()=>set(key,{...group,rules:[...group.rules,{code:"",url:""}]})}><Plus size={15}/>{t.addRule}</button></div>;
 };
 const parameters = <div className="qr-rule-list"><p className="field-help">{t.parameterHelp}</p>{value.parameters.map((param,index)=><div className="qr-destination-rule" key={index}><label className="library-field">{t.parameterName}<input value={param.name} maxLength={64} onChange={e=>set("parameters",value.parameters.map((p,i)=>i===index?{...p,name:e.target.value}:p))}/></label><label className="library-field">{t.parameterValue}<input value={param.value} maxLength={200} onChange={e=>set("parameters",value.parameters.map((p,i)=>i===index?{...p,value:e.target.value}:p))}/></label><button type="button" className="qr-remove-rule" aria-label={`${t.remove} ${t.parameterName} ${index+1}`} onClick={()=>set("parameters",value.parameters.filter((_,i)=>i!==index))}><Trash2 size={16}/></button></div>)}<button type="button" className="qr-add-rule" disabled={value.parameters.length>=10} onClick={()=>set("parameters",[...value.parameters,{name:"",value:""}])}><Plus size={15}/>{t.addParameter}</button></div>;
 return <div className="qr-property-editor">
  {appearanceFields}
  {notice && <p className="qr-properties-notice">{notice}</p>}
  <SettingsSection title={t.schedule} description={t.scheduleHelp} icon={Clock3}>
   <SettingsToggle label={t.scheduleEnabled} disabled={!linked} checked={value.schedule.enabled} onChange={enabled=>set("schedule",{...value.schedule,enabled})}/>
   {(value.schedule.enabled || value.validity.enabled) && <div className="qr-settings-fields"><label className="library-field">{t.timeZone}<Select value={value.schedule.timeZone} onChange={e=>set("schedule",{...value.schedule,timeZone:e.target.value})}>{["Asia/Bangkok","Asia/Shanghai","Asia/Tokyo","Europe/London","America/New_York","UTC"].map(zone=><option key={zone}>{zone}</option>)}</Select></label></div>}
   {value.schedule.enabled && <div className="qr-settings-fields"><fieldset className="qr-weekdays"><legend>{t.days}</legend>{t.weekdays.map((day,i)=><label key={i}><input type="checkbox" checked={value.schedule.days.includes(i)} onChange={e=>set("schedule",{...value.schedule,days:e.target.checked?[...value.schedule.days,i]:value.schedule.days.filter(d=>d!==i)})}/><span>{day}</span></label>)}</fieldset><div className="qr-settings-pair"><label className="library-field">{t.from}<input type="time" value={value.schedule.from} onChange={e=>set("schedule",{...value.schedule,from:e.target.value})}/></label><label className="library-field">{t.until}<input type="time" value={value.schedule.until} onChange={e=>set("schedule",{...value.schedule,until:e.target.value})}/></label></div></div>}
   <QRValiditySettings locale={locale} value={value.validity} onChange={next=>set("validity",next)} disabled={!linked} variant="publication"/>
  </SettingsSection>
  <SettingsSection title={t.basic} description={t.basicHelp} icon={Info}>
   {!managedPDF && <><SettingsToggle label={t.multilingual} checked={value.languages.enabled} disabled={!linked} onChange={enabled=>set("languages",{...value.languages,enabled})}/>{linked && ruleList("languages")}
   <SettingsToggle label={t.multinational} checked={value.countries.enabled} disabled={!linked} onChange={enabled=>set("countries",{...value.countries,enabled})}/>{linked && ruleList("countries")}</>}
   {!linked && <p className="field-help">{t.linkOnly}</p>}
   <div className="qr-basic-fields">{contentFields}</div>
   {linked && <div className="qr-basic-url" role="group" aria-label={t.urlSettings}><QRURLSettingsEditor locale={locale} value={value.url} onChange={url=>set("url",url)} origin={publicOrigin} redirect={redirect} supported={supportsCustomURL} dynamic={dynamicMode} onDynamic={onDynamicMode} required={managedPDF || requiresDynamic(value)}/></div>}
   {linked && !managedPDF && <details className="qr-inline-parameters"><summary>{t.parameters}</summary>{parameters}</details>}
  </SettingsSection>
  <SettingsSection title={t.stats} description={t.statsHelp} icon={ChartPie}>
   <SettingsRow title={t.dates}><QRValiditySettings locale={locale} value={value.validity} onChange={next=>set("validity",next)} disabled={!linked}/><p className="field-help">{t.timeZone}: {value.schedule.timeZone}</p></SettingsRow>
   <SettingsRow title={t.scanLimit}><SettingsToggle label={t.limitEnabled} disabled={!linked} checked={value.scanLimit.enabled} onChange={enabled=>set("scanLimit",{...value.scanLimit,enabled})}/>{value.scanLimit.enabled && <label className="library-field">{t.maxScans}<input type="number" min={1} max={1000000000} step={1} value={value.scanLimit.max} onChange={e=>set("scanLimit",{...value.scanLimit,max:Number(e.target.value)})}/></label>}</SettingsRow>
  </SettingsSection>
  <SettingsSection title={t.elements} description={t.elementsHelp} icon={Settings2}>
   {folderFields && <SettingsRow title={t.folder}>{folderFields}</SettingsRow>}
   {linked && dynamicMode && <><SettingsRow title={t.domain}><label className="library-field">{t.domain}<Select disabled={!linked} value={value.domain} onChange={e=>set("domain",e.target.value)}><option value="">{t.defaultDomain}</option>{domains.map(domain=><option key={domain.value} value={domain.value}>{domain.label}</option>)}</Select></label><p className="field-help">{t.domainHelp}</p></SettingsRow>
   <SettingsRow title={t.password}><SettingsToggle label={t.passwordEnabled} disabled={!linked} checked={value.passwordEnabled} onChange={enabled=>set("passwordEnabled",enabled)}/>{value.passwordEnabled && <label className="library-field">{hasPassword ? t.changePassword : t.newPassword}<input type="password" aria-label={hasPassword ? t.changePassword : t.newPassword} aria-describedby="qr-access-password-help" autoComplete="new-password" minLength={QR_PASSWORD_MIN_LENGTH} maxLength={QR_PASSWORD_MAX_LENGTH} value={password} onChange={e=>onPassword(e.target.value)}/><small id="qr-access-password-help">{t.passwordHelp}</small></label>}</SettingsRow>
   </>}
  </SettingsSection>
  {error && <p role="alert" className="field-error">{error}</p>}
 </div>;
}

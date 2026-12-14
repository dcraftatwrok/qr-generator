"use client";
import { Select } from "./ui/select";
import { isLinkKind, type ContentKind, type ContentValues } from "@/domain/qr-content";
import { contentMessages } from "@/i18n/content-messages";
import { messages, type Locale } from "@/i18n/messages";
export function QRContentFields({ kind, values, onChange, locale, error }: { kind: ContentKind; values: ContentValues; onChange: (key: string, value: string) => void; locale: Locale; error?: string }) {
  const t = contentMessages[locale], base = messages[locale];
  const field = (key: keyof typeof t, type = "text", required = false) => <div className="field" key={key}><label htmlFor={`content-${key}`}>{t[key] as string}<span>{required ? base.required : t.optional}</span></label><input id={`content-${key}`} type={type} value={values[key] ?? ""} onChange={e => onChange(key, e.target.value)} maxLength={key === "password" ? 128 : 254} required={required} autoComplete="off" spellCheck={false} aria-describedby="content-help" placeholder={key === "phone" ? "+66812345678" : key === "website" ? "https://example.com" : undefined}/></div>;
  const body = <div className="field"><label htmlFor="content-body">{t.body}<span>{t.optional}</span></label><textarea id="content-body" value={values.body ?? ""} onChange={e => onChange("body", e.target.value)} maxLength={800} rows={3}/></div>;
  let help = t.messageHelp;
  if (isLinkKind(kind)) help = t.linkHelp;
  if (kind === "wifi") help = t.wifiHelp;
  if (kind === "vcard") help = t.cardHelp;
  if (kind === "barcode") help = t.barcodeHelp;
  return <div className="content-form">
    {isLinkKind(kind) ? <div className="field"><label htmlFor="content-value">{t.link} {t.labels[kind]}<span>{base.required}</span></label><input id="content-value" type="url" value={values.value ?? ""} onChange={e => onChange("value", e.target.value)} placeholder="https://example.com/..." spellCheck={false} maxLength={800} aria-invalid={!!error} aria-describedby="content-help"/></div> : null}
    {kind === "barcode" && <div className="field"><label htmlFor="content-value">{t.data}<span>{base.required}</span></label><textarea id="content-value" value={values.value ?? ""} onChange={e => onChange("value", e.target.value)} rows={4} maxLength={800} aria-describedby="content-help"/></div>}
    {kind === "wifi" && <>{field("ssid", "text", true)}<div className="field"><label htmlFor="content-security">{t.security}</label><Select id="content-security" value={values.security || "WPA"} onChange={e => onChange("security", e.target.value)}><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">{t.open}</option></Select></div>{values.security !== "nopass" && field("password", "password", true)}<label className="content-checkbox"><input type="checkbox" checked={values.hidden === "true"} onChange={e => onChange("hidden", String(e.target.checked))}/>{t.hidden}</label></>}
    {kind === "vcard" && <><div className="content-two-col">{field("firstName", "text", true)}{field("lastName")}</div>{field("company")}{field("phone", "tel")}{field("email", "email")}{field("website", "url")}</>}
    {(kind === "sms" || kind === "whatsapp") && <>{field("phone", "tel", true)}<p className="field-help">{t.phoneHelp}</p>{body}</>}
    {kind === "email" && <>{field("email", "email", true)}{field("subject")}{body}</>}
    <p id="content-help" className="field-help">{help}</p>
    {error && <p role="status" className="field-error">{error}</p>}
  </div>;
}

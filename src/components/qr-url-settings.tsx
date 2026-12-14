"use client";
import { Link2 } from "lucide-react";
import { SettingsToggle } from "./ui/settings-section";
import { defaultQRURL, isCustomSlug, type QRURLSettings } from "@/domain/qr-url";
import { qrPropertyMessages } from "@/i18n/qr-property-messages";
import type { Locale } from "@/i18n/messages";

export function QRURLSettingsEditor({ locale, value = defaultQRURL(), onChange, origin, redirect, supported, dynamic, onDynamic, required }: {
  locale: Locale; value?: QRURLSettings; onChange: (value: QRURLSettings) => void;
  origin: string; redirect?: string; supported: boolean | null; dynamic: boolean;
  onDynamic: (value: boolean) => void; required: boolean;
}) {
  const t = qrPropertyMessages[locale];
  const invalid = !value.automatic && !isCustomSlug(value.slug);
  if (redirect) return <div className="qr-url-settings">
    <label className="library-field" htmlFor="qr-uri">{t.urlSavedLabel}</label>
    <input id="qr-uri" className="qr-uri-readonly" readOnly value={redirect} aria-describedby="qr-uri-help"/>
    <p id="qr-uri-help" className="field-help">{t.urlLocked}</p>
  </div>;

  return <div className="qr-url-settings">
    {!required && <SettingsToggle label={t.urlReusable} checked={dynamic} onChange={onDynamic}/>}
    {dynamic ? <>
      {(supported === true || !value.automatic) && <button type="button" className="qr-url-mode" onClick={() => onChange({ ...value, automatic: !value.automatic })}>
        {value.automatic ? t.urlCustomize : t.urlUseAutomatic}
      </button>}
      {value.automatic ? <div className="qr-url-pending" role="status">
        <Link2 size={20} aria-hidden="true"/>
        <div><strong>{t.urlPendingTitle}</strong><p>{t.urlPendingHelp}</p></div>
      </div> : <>
        <label className="library-field" htmlFor="qr-uri">{t.urlSuffixLabel}</label>
        <div className="qr-uri-input" data-invalid={invalid}>
          <span>{origin}/r/</span><input id="qr-uri" value={value.slug} maxLength={64} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            placeholder="my-menu" aria-invalid={invalid} aria-describedby={invalid ? "qr-uri-help qr-uri-error" : "qr-uri-help"}
            onChange={event => onChange({ ...value, slug: event.target.value })}/>
        </div>
        <p id="qr-uri-help" className="field-help">{t.urlSlugHelp}</p>
        {invalid && <p id="qr-uri-error" className="field-error" role="alert">{value.slug ? t.urlInvalid : t.urlRequired}</p>}
      </>}
    </> : <p className="field-help">{t.urlStaticHelp}</p>}
  </div>;
}

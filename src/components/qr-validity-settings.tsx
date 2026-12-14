import type { QRProperties } from "@/domain/qr-properties";
import type { Locale } from "@/i18n/messages";
import { qrPropertyMessages } from "@/i18n/qr-property-messages";
import { SettingsToggle } from "./ui/settings-section";

export function QRValiditySettings({ locale, value, onChange, disabled, variant = "validity" }: {
  locale: Locale; value: QRProperties["validity"]; onChange: (value: QRProperties["validity"]) => void;
  disabled: boolean; variant?: "validity" | "publication";
}) {
  const t = qrPropertyMessages[locale], publication = variant === "publication";
  return <div className="qr-validity-settings">
    <SettingsToggle label={publication ? t.publicationEnabled : t.datesEnabled} disabled={disabled} checked={value.enabled} onChange={enabled => onChange({ ...value, enabled })}/>
    {value.enabled && <>
      <div className="qr-settings-pair">
        <label className="library-field">{publication ? t.publicationAt : t.startsAt}<input type="datetime-local" value={value.startsAt} disabled={disabled} onChange={e => onChange({ ...value, startsAt: e.target.value })}/></label>
        <label className="library-field">{publication ? t.optionalEnd : t.endsAt}<input type="datetime-local" value={value.endsAt} disabled={disabled} onChange={e => onChange({ ...value, endsAt: e.target.value })}/></label>
      </div>
      {publication && <p className="field-help">{t.publicationHelp}</p>}
    </>}
  </div>;
}

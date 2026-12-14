import { createElement } from "react";
import { illustratedFrames, isIllustrated, frameQRBox } from "@/domain/illustrated-frames";
import { Check, QrCode } from "lucide-react";
import { BRAND_LIMIT, CAPTION_LIMIT, designText, frameTextColors, frameColors, frameIds, type FrameId } from "@/domain/qr-design";
import { designMessages } from "@/i18n/design-messages";
import type { Locale } from "@/i18n/messages";

type Props = {
  frameColor: string; onFrameColor: (color: string) => void;
  locale: Locale; frame: FrameId; brand: string; caption: string;
  onFrame: (frame: FrameId) => void; onBrand: (brand: string) => void; onCaption: (caption: string) => void;
};

export function QRDesignPicker({ frameColor, onFrameColor, locale, frame, brand, caption, onFrame, onBrand, onCaption }: Props) {
  const t = designMessages[locale];
  return <section className="business-design" aria-labelledby="business-heading">
    <div className="divider"/>
    <div className="collection-label"><span/>{t.collection}</div>
    <h3 id="business-heading">{t.heading}</h3>
    <p className="collection-help">{t.help}</p>
    <div className="frame-options" role="group" aria-labelledby="business-heading">
      {frameIds.map(id => <button type="button" key={id} aria-pressed={frame === id} onClick={() => onFrame(id)} className={`frame-option ${frame === id ? "is-selected" : ""}`} data-testid={`frame-${id}`}>
        <span className={`frame-sample sample-${id}`} aria-hidden="true">{isIllustrated(id) ? <svg viewBox="0 0 1024 1024" className="illustrated-sample"><g fill="white" stroke="currentColor" strokeWidth="18" strokeLinejoin="round" strokeLinecap="round">{illustratedFrames[id].map((item, index) => createElement(item.tag, { ...item.attrs, key: index }))}</g><svg x={frameQRBox(id).x} y={frameQRBox(id).y} width="512" height="512" viewBox="0 0 24 24"><rect width="24" height="24" fill="white"/><QrCode x="2" y="2" width="20" height="20"/></svg><text x="512" y="935" textAnchor="middle" fontSize="64" fill="currentColor">SCAN ME</text></svg> : <span className="sample-card" style={id === "boutique" ? { background: frameColor, color: frameTextColors(frameColor).ink } : undefined}><QrCode strokeWidth={1.5}/>{id !== "none" && <><i/><span>YOUR BRAND</span><b>SCAN ME</b></>}</span>}</span>
        <span className="frame-name">{t.names[id]}{frame === id && <Check size={13}/>}</span>
        <span className="frame-description">{t.descriptions[id]}</span>
      </button>)}
    </div>
    {frame !== "none" && <div className="frame-fields">
      <div className="frame-fields-heading"><span className={`palette-dot palette-${frame}`} style={frame === "boutique" ? { background: frameColor } : undefined}/><strong>{t.names[frame]}</strong><span>{t.selected}</span></div>
      {frame === "boutique" && <fieldset className="frame-color-picker"><legend>{t.frameColor}</legend><div className="frame-color-options">{frameColors.map(value => <button type="button" key={value} aria-label={`${t.frameColor} ${value}`} aria-pressed={frameColor === value} className="frame-color-swatch" style={{ background: value }} onClick={() => onFrameColor(value)}>{frameColor === value && <Check size={17}/>}</button>)}<label className="custom-frame-color" htmlFor="frame-color"><input id="frame-color" type="color" value={frameColor} onChange={event => onFrameColor(event.target.value)}/><span>{t.customColor}</span></label></div><span className="color-value">{frameColor.toUpperCase()}</span></fieldset>}
      <label htmlFor="business-name">{t.brand}<span>{Array.from(brand).length}/{BRAND_LIMIT}</span></label>
      <input id="business-name" value={brand} placeholder={t.brandPlaceholder} onChange={event => onBrand(designText(event.target.value, BRAND_LIMIT))} autoComplete="off"/>
      <label htmlFor="frame-caption">{t.caption}<span>{Array.from(caption).length}/{CAPTION_LIMIT}</span></label>
      <input id="frame-caption" value={caption} onChange={event => onCaption(designText(event.target.value, CAPTION_LIMIT))} autoComplete="off"/>
    </div>}
  </section>;
}

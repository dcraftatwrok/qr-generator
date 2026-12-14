import { PDFCollectionPage } from "./pdf/pdf-collection-page";
import { WelcomeScreen } from "./welcome/welcome-screen";
import { PDFDocumentPage } from "./pdf/pdf-document-page";
import type { PDFPageConfig } from "@/domain/pdf-page";
import { pdfMessages } from "@/i18n/pdf-messages";
import { ArrowUpRight, BatteryFull, Signal, Globe2, MessageSquare, QrCode, UserRound, Wifi } from "lucide-react";
import { makePayload } from "@/domain/qr-payload";
import { isLinkKind, type ContentKind, type ContentValues } from "@/domain/qr-content";
import { contentMessages } from "@/i18n/content-messages";
import { studioFlowMessages } from "@/i18n/studio-flow-messages";
import type { Locale } from "@/i18n/messages";

// Presentation only: reuse domain validation before creating an actionable link. No remote fetch or embed.
export function MobileContentPreview({ kind, values, valid, choosing, name, locale, pdf, destinationURL, welcomePreview=0 }: {
  destinationURL?: string;
  welcomePreview?:number; pdf?: PDFPageConfig; kind: ContentKind | null; values: ContentValues; valid: boolean; choosing: boolean; name: string; locale: Locale;
}) {
  const t = studioFlowMessages[locale], ct = contentMessages[locale], link = kind !== null && isLinkKind(kind);
  const website = kind === "url" ? makePayload("url", destinationURL ?? "").data : undefined;
  const pdfContent=pdf?(pdf.schemaVersion===2?<PDFCollectionPage config={pdf} locale={locale} preview/>:<PDFDocumentPage config={pdf} locale={locale} preview/>):null;
  const Icon = link ? Globe2 : kind === "wifi" ? Wifi : kind === "vcard" ? UserRound : MessageSquare;
  return <div className="mobile-content-preview" data-testid="mobile-content-preview">
    <div className="phone-frame"><div className="phone-screen">
      <div className="phone-status" aria-hidden="true"><span>9:41</span><span className="phone-status-icons"><Signal/><Wifi/><BatteryFull/></span></div>
      <div className="phone-content" tabIndex={0} role="region" aria-label={t.contentPreview}>
      {kind === "pdf" && pdf && !choosing ? (pdf.welcome?.enabled&&pdf.welcome.image?<WelcomeScreen key={`${welcomePreview}-${pdf.welcome.image.id}-${pdf.welcome.seconds}-${pdf.welcome.effect??"none"}`} active={welcomePreview>0} seconds={pdf.welcome.seconds} effect={pdf.welcome.effect} imageSrc={`/api/library/welcome-assets/${pdf.welcome.image.id}`} locale={locale}>{pdfContent}</WelcomeScreen>:pdfContent) : !kind || choosing || !(kind === "url" ? website : valid) ? <div className="phone-empty"><span><QrCode size={42}/></span><p>{choosing ? t.choose : t.empty}</p></div> : kind === "url" && website ? <>
        <div className="phone-content-heading">
          <span className="phone-content-icon"><Globe2 size={25} aria-hidden="true"/></span>
          <small>{t.scanOpensWebsite}</small>
          <h3>{new URL(website).hostname}</h3>
        </div>
        <div className="phone-content-card">
          <small>{t.opens}</small>
          <p className="phone-link">{website}</p>
          <a className="phone-open-website" href={website} target="_blank" rel="noopener noreferrer" aria-label={t.openWebsiteNewTab}>
            {t.openWebsite}<ArrowUpRight size={17} aria-hidden="true"/>
          </a>
        </div>
      </> : <>
        <div className="phone-content-heading"><span className="phone-content-icon"><Icon size={25}/></span><small>{ct.labels[kind]}</small><h3>{name || ct.labels[kind]}</h3></div>
        <div className="phone-content-card">
          {link ? <><small>{t.opens}</small><p className="phone-link">{values.value}</p></>
            : kind === "wifi" ? <><Wifi size={32}/><h4>{values.ssid}</h4><p>{t.network}</p><small>{values.security === "nopass" ? ct.open : t.protected}</small></>
            : kind === "vcard" ? <><h4>{[values.firstName, values.lastName].filter(Boolean).join(" ")}</h4>{[values.company, values.phone, values.email, values.website].filter(Boolean).map((line, i) => <p key={i}>{line}</p>)}</>
            : kind === "text" || kind === "barcode" ? <p className="phone-message">{values.value}</p>
            : <><small>{kind === "email" ? ct.email : ct.phone}</small><p>{values.email || values.phone}</p>{values.subject && <h4>{values.subject}</h4>}<p className="phone-message">{values.body}</p></>}
        </div>
      </>}
      </div>
      <div className="phone-home-indicator" aria-hidden="true"/>
    </div></div>
    {kind && <p className="phone-preview-note">{kind === "pdf" && pdf ? pdfMessages[locale].previewNote : link ? t.linkPreview : t.dataPreview}</p>}
  </div>;
}

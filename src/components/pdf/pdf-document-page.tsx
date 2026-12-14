import type { ReactNode } from "react";
import { pdfAppearance } from "./pdf-appearance";
import type { PDFSinglePage } from "@/domain/pdf-page";
import { pdfMessages } from "@/i18n/pdf-messages";
import type { Locale } from "@/i18n/messages";

export function PDFDocumentPage({config,locale,href,preview=false,coverImageSrc,footer,layout='document'}: {config:PDFSinglePage;locale:Locale;href?:string;preview?:boolean;coverImageSrc?:string;footer?:ReactNode;layout?:'document'|'collection'}) {
 const t=pdfMessages[locale];
 const imageSrc=coverImageSrc??(preview&&config.cover?`/api/library/welcome-assets/${config.cover.id}`:undefined);
 return <article className="pdf-document-page" data-layout={layout} data-template={config.template} data-theme={config.theme} data-custom-navigation={!!config.appearance?.navigationColor} style={pdfAppearance(config).style}>
  <div className="pdf-page-top"><span className="pdf-brand-mark" aria-hidden="true">↗</span><span>{config.brand || (preview?t.sampleBrand:t.document)}</span><span className="pdf-edition">PDF</span></div>
  <div className="pdf-page-hero">
   {config.cover&&imageSrc?<div className="pdf-document-art pdf-cover-art"><img src={imageSrc} alt={`${t.cover}: ${config.title||t.document}`}/></div>:<div className="pdf-document-art" aria-hidden="true"><div className="pdf-art-sheet"><span>PDF</span><div/><i/><i/><i/><b>↗</b></div><span className="pdf-art-circle"/></div>}
   <div className="pdf-page-copy"><p className="pdf-page-eyebrow">{t.document}</p><h2>{config.title || t.sampleTitle}</h2><p className="pdf-page-description">{config.description || (preview?t.sampleDescription:"")}</p></div>
  </div>
  <div className="pdf-page-bottom">
   {footer??<><div className="pdf-document-meta"><span className="pdf-file-badge">PDF</span><div><strong>{config.source.type==="upload"?config.source.name:config.title||t.document}</strong><small>{config.source.type==="upload"?`${(config.source.size/1024/1024).toFixed(1)} MB`:t.document}</small></div><span aria-hidden="true">↗</span></div>
   {href && !preview ? <a className="pdf-open-document" href={href} rel="noreferrer">{config.button || t.open}<span aria-hidden="true">↗</span></a> : <span className="pdf-open-document" aria-hidden="true">{config.button||t.open}<span>↗</span></span>}
   </>}<p className="pdf-page-footer">{config.brand || "QR Studio"}</p>
  </div>
 </article>;
}

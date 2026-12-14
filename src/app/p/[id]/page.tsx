import { PDFCollectionPage, type PDFDocumentLinks } from "@/components/pdf/pdf-collection-page";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";
import { notFound } from "next/navigation";
import { PDFDocumentPage } from "@/components/pdf/pdf-document-page";
import { redirectRepository } from "@/infrastructure/library/redirect-repository";
import { issuePDFGrant, verifyPDFGrant } from "@/infrastructure/pdf/grants";
import { resolveQR } from "@/application/qr-redirect";
import { isPublicQRId } from "@/domain/qr-url";
import { isLocale } from "@/i18n/messages";
export const dynamic = "force-dynamic";
export const metadata = { title: "PDF · QR Studio", robots: { index:false, follow:false }, referrer:"no-referrer" as const };
export default async function PDFPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{grant?:string;lang?:string;doc?:string}>}){
 const {id}=await params,{grant,lang,doc}=await searchParams;
 if(!isPublicQRId(id)||typeof grant!=="string"||!grant||grant.length>1024)notFound();
 const qr=await redirectRepository.get(id);
 if(!qr||!await verifyPDFGrant(grant,{publicId:id,version:qr.version,fileId:"page"}))notFound();
 const result=resolveQR(qr,new Date(),[],"");
 if(!result.pdf)notFound();
 const pdf=result.pdf,locale=lang&&isLocale(lang)?lang:"th",welcome=pdf.welcome;
 const coverImageSrc=pdf.cover?`/r/${id}?cover=1&grant=${await issuePDFGrant({publicId:id,version:qr.version,fileId:`cover:${pdf.cover.id}`})}`:undefined;
 let document;
 if(pdf.schemaVersion===2){
  const documents=pdf.documents.filter(d=>d.enabled),links:PDFDocumentLinks={};
  for(const d of documents){
   const source=d.source;
   links[d.id]={href:source.type==='url'?source.url:`/r/${id}?download=1&doc=${d.id}&grant=${await issuePDFGrant({publicId:id,version:qr.version,fileId:`document:${d.id}:file:${source.fileId}`})}`,...(d.cover?{cover:`/r/${id}?cover=1&doc=${d.id}&grant=${await issuePDFGrant({publicId:id,version:qr.version,fileId:`document:${d.id}:cover:${d.cover.id}`})}`}:{})};
  }
  document=<PDFCollectionPage config={{...pdf,documents}} locale={locale} links={links} coverImageSrc={coverImageSrc} initialDocument={typeof doc==='string'?doc:undefined}/>;
 }else{
  const source=pdf.source;
  const href=source.type==='url'?source.url:`/r/${id}?download=1&grant=${await issuePDFGrant({publicId:id,version:qr.version,fileId:source.fileId})}`;
  document=<PDFDocumentPage config={pdf} locale={locale} href={href} coverImageSrc={coverImageSrc}/>;
 }
 const imageSrc=welcome?.enabled&&welcome.image?`/r/${id}?welcome=1&grant=${await issuePDFGrant({publicId:id,version:qr.version,fileId:`welcome:${welcome.image.id}`})}`:null;
 return <main className="pdf-public-shell">{imageSrc&&welcome?<WelcomeScreen seconds={welcome.seconds} effect={welcome.effect} locale={locale} imageSrc={imageSrc}>{document}</WelcomeScreen>:document}</main>;
}

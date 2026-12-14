import { validateImageAsset,type ImageAsset } from "./image-asset";
import { validateWelcomeScreen, type WelcomeScreenConfig } from "./welcome-screen";
import { makePayload } from "./qr-payload";
export const pdfTemplates = ["folio", "minimal", "bold", "split"] as const;
export const pdfThemes = ["forest", "ocean", "plum", "terracotta", "slate", "rose"] as const;
export const pdfFonts = ["noto", "sarabun", "prompt", "kanit", "anuphan", "arial", "georgia", "courier"] as const;
export type PDFAppearance = Partial<Record<"primary" | "accent" | "headingColor" | "bodyColor" | "navigationColor", string>> & {
  headingFont?: typeof pdfFonts[number]; bodyFont?: typeof pdfFonts[number];
};
export const isPDFColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
export function validatePDFAppearance(raw: unknown): PDFAppearance {
  if (!object(raw)) throw new Error("invalidPDF");
  const result: PDFAppearance = {};
  const keys = ["primary","accent","headingColor","bodyColor","navigationColor","headingFont","bodyFont"];
  if (Object.keys(raw).some(key => !keys.includes(key))) throw new Error("invalidPDF");
  for (const key of keys) {
    if (!Object.hasOwn(raw,key)) continue;
    const value=raw[key];
    if (["primary","accent","headingColor","bodyColor","navigationColor"].includes(key) && isPDFColor(value)) Object.assign(result,{[key]:value.toLowerCase()});
    else if (["headingFont","bodyFont"].includes(key) && pdfFonts.includes(value as typeof pdfFonts[number])) Object.assign(result,{[key]:value});
    else throw new Error("invalidPDF");
  }
  return result;
}
export type PDFSource = { type: "url"; url: string } | { type: "upload"; fileId: string; name: string; size: number };
export type PDFPresentation = {
  template: typeof pdfTemplates[number]; theme: typeof pdfThemes[number];
  appearance?: PDFAppearance;
  welcome?: WelcomeScreenConfig;
  cover?: ImageAsset;
  title: string; description: string; brand: string; button: string;
};
export type PDFDocument = {id:string;enabled:boolean;title:string;description:string;button:string;source:PDFSource;cover?:ImageAsset};
export type PDFSinglePage = PDFPresentation & {source:PDFSource;schemaVersion?:never;documents?:never;startView?:never};
export type PDFCollection = PDFPresentation & {schemaVersion:2;documents:PDFDocument[];startView:'list'|'presentation';source?:never};
export type PDFPageConfig = PDFSinglePage | PDFCollection;
export const PDF_MAX_DOCUMENTS=10;
export const PDF_COLLECTION_MAX_BYTES=50*1024*1024;
export const isPDFDocumentId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
export const PDF_MAX_BYTES = 10 * 1024 * 1024;
export const defaultPDFPage = (url = ""): PDFSinglePage => ({ template:"folio", theme:"forest", title:"", description:"", brand:"", button:"", source:{type:"url",url} });
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max: number, multiline = false): v is string => typeof v === "string" && Array.from(v).length <= max && !(multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/).test(v);
export function validatePDFSource(raw:unknown):PDFSource{
  if(!object(raw))throw new Error("invalidPDF");
  const s=raw;
  let source: PDFSource;
  if (s.type === "url" && Object.keys(s).every(k => ["type","url"].includes(k)) && typeof s.url === "string") {
    const result = makePayload("url",s.url);
    if (!result.data) throw new Error("invalidPDF");
    source = {type:"url",url:result.data};
  } else if (s.type === "upload" && Object.keys(s).every(k => ["type","fileId","name","size"].includes(k))
    && typeof s.fileId === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s.fileId)
    && text(s.name,180) && !!s.name.trim() && typeof s.size === "number" && Number.isInteger(s.size) && s.size>0 && s.size<=PDF_MAX_BYTES) {
    source = {type:"upload",fileId:s.fileId,name:s.name,size:s.size};
  } else throw new Error("invalidPDF");
  return source;
}

export function pdfDocuments(pdf:PDFPageConfig):PDFDocument[]{
 return pdf.schemaVersion===2?pdf.documents:[{id:'legacy',enabled:true,title:pdf.title,description:pdf.description,button:pdf.button,source:pdf.source,...(pdf.cover?{cover:pdf.cover}:{})}];
}
export function pdfDocumentPage(pdf:PDFPageConfig,document:PDFDocument):PDFSinglePage{
 return {template:pdf.template,theme:pdf.theme,appearance:pdf.appearance,brand:pdf.brand,title:document.title,description:document.description,button:document.button,source:document.source,...(document.cover?{cover:document.cover}:{})};
}
export function pdfOverviewPage(pdf:PDFPageConfig):PDFSinglePage{
 if(pdf.schemaVersion!==2)return pdf;
 const {schemaVersion,documents,startView,...presentation}=pdf;
 return {...presentation,source:documents.find(d=>d.enabled)?.source??{type:'url',url:''}};
}
export function pdfUploadedBytes(documents:PDFDocument[]){
 const assets=new Map<string,number>();for(const d of documents)if(d.source.type==='upload')assets.set(d.source.fileId,d.source.size);
 return [...assets.values()].reduce((a,b)=>a+b,0);
}
// Capacity also applies to drafts and queued uploads; readiness is validated separately.
export function withinPDFCollectionCapacity(count: number, bytes: number): boolean {
 return Number.isInteger(count) && count >= 0 && count <= PDF_MAX_DOCUMENTS
  && Number.isInteger(bytes) && bytes >= 0 && bytes <= PDF_COLLECTION_MAX_BYTES;
}
export function validatePDFDocument(raw:unknown):PDFDocument{
 if(!object(raw)||Object.keys(raw).some(k=>!['id','enabled','title','description','button','source','cover'].includes(k))||!isPDFDocumentId(raw.id)||typeof raw.enabled!=='boolean'||!text(raw.title,120)||!raw.title.trim()||!text(raw.description,600,true)||!text(raw.button,40))throw new Error('invalidPDF');
 return {id:raw.id,enabled:raw.enabled,title:raw.title.trim(),description:raw.description,button:raw.button,source:validatePDFSource(raw.source),...(raw.cover!==undefined?{cover:validateImageAsset(raw.cover)}:{})};
}
export function validatePDFPage(raw: unknown): PDFPageConfig {
 if(!object(raw))throw new Error('invalidPDF');
 const collection=raw.schemaVersion===2;
 const allowed=['template','theme','title','description','brand','button','appearance','welcome','cover',...(collection?['schemaVersion','documents','startView']:['source'])];
 if(Object.keys(raw).some(k=>!allowed.includes(k))||!pdfTemplates.includes(raw.template as PDFPresentation['template'])||!pdfThemes.includes(raw.theme as PDFPresentation['theme'])||!text(raw.title,120)||!raw.title.trim()||!text(raw.description,600,true)||!text(raw.brand,80)||!text(raw.button,40))throw new Error('invalidPDF');
 const base:PDFPresentation={...(raw.cover!==undefined?{cover:validateImageAsset(raw.cover)}:{}),...(raw.welcome!==undefined?{welcome:validateWelcomeScreen(raw.welcome)}:{}),...(raw.appearance!==undefined?{appearance:validatePDFAppearance(raw.appearance)}:{}),template:raw.template as PDFPresentation['template'],theme:raw.theme as PDFPresentation['theme'],title:raw.title.trim(),description:raw.description,brand:raw.brand,button:raw.button};
 if(!collection)return {...base,source:validatePDFSource(raw.source)};
 if(!Array.isArray(raw.documents)||raw.documents.length<1||raw.documents.length>PDF_MAX_DOCUMENTS||!['list','presentation'].includes(raw.startView as string))throw new Error('invalidPDF');
 const documents=raw.documents.map(validatePDFDocument);
 if(new Set(documents.map(d=>d.id)).size!==documents.length||!documents.some(d=>d.enabled)||!withinPDFCollectionCapacity(documents.length,pdfUploadedBytes(documents)))throw new Error('invalidPDF');
 return {...base,schemaVersion:2,startView:raw.startView as PDFCollection['startView'],documents};
}

export function isPDFPageReady(value: PDFPageConfig) { try { validatePDFPage(value); return true; } catch { return false; } }
// A file signature/size check, not a malware scanner or full PDF parser.
export function validPDFBytes(bytes: Uint8Array) {
  return bytes.length>=12 && bytes.length<=PDF_MAX_BYTES
    && /^%PDF-\d\.\d/.test(new TextDecoder().decode(bytes.subarray(0,8)))
    && /%%EOF\s*$/.test(new TextDecoder().decode(bytes.subarray(-1024)));
}

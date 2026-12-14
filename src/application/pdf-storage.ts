import { assertImageOwned } from "./image-storage";
import { LibraryError } from "@/domain/qr-library";
import { pdfDocuments, type PDFPageConfig } from "@/domain/pdf-page";
import type { AssetStorage } from "./asset-storage";
export type { StoredAsset as PDFAsset, AssetStorage as PDFStorage } from "./asset-storage";

export async function assertPDFSourceOwned(storage:AssetStorage,owner:string,pdf?:PDFPageConfig){
 if(!pdf)return;
 for(const {source} of pdfDocuments(pdf)){
  if(source.type!=="upload")continue;
  const asset=await storage.metadata(owner,source.fileId);
  if(!asset||asset.name!==source.name||asset.size!==source.size)throw new LibraryError("invalid");
 }
}

export async function assertPDFAssetsOwned(pdfStorage:AssetStorage,imageStorage:AssetStorage,owner:string,pdf?:PDFPageConfig){
 if(!pdf)return;
 await assertPDFSourceOwned(pdfStorage,owner,pdf);
 await assertImageOwned(imageStorage,owner,pdf.cover);
 await assertImageOwned(imageStorage,owner,pdf.welcome?.image);
 if(pdf.schemaVersion===2)for(const document of pdf.documents)await assertImageOwned(imageStorage,owner,document.cover);
}

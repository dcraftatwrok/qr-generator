"use client";
import { downloadBlob } from "../browser/download";
import { savedPayload } from "@/domain/qr-library";
import type { SavedQRConfig } from "@/domain/qr-library";
import { browserQRRenderer, artworkBlob } from "@/infrastructure/qr-artwork";
export function renderSavedQR(c:SavedQRConfig){const result=savedPayload(c);if(!result.data)throw new Error('Invalid saved QR');return browserQRRenderer.render({payload:result.data,color:c.color,shape:c.shape,logo:c.logo,size:c.size,design:{frame:c.frame,frameColor:c.frameColor,brand:c.brand,caption:c.caption}});}
export async function downloadSavedQR(c:SavedQRConfig,id:string,format:'png'|'svg'){
  const artwork=await renderSavedQR(c),blob=await artworkBlob(artwork,format);
  downloadBlob(blob, `qr-${id}.${format}`);
}

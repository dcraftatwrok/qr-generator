"use client";
import { useDocumentMetadata } from "./hooks/use-document-metadata";
import { useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import type { SavedQR } from "@/domain/qr-library";
import type { Locale } from "@/i18n/messages";
import { libraryMessages } from "@/i18n/library-messages";
import { SavedQRImage } from "./saved-qr-image";
export function QRPrintScreen({item,locale}:{item:SavedQR;locale:Locale}){
  const [ready,setReady]=useState(false),t=libraryMessages[locale];
  useDocumentMetadata(locale, item.name);
  return <main className="qr-print-page"><div className="qr-print-controls"><Link href={`/my-qr?lang=${locale}`}>{t.back}</Link><button className="library-primary" disabled={!ready} onClick={()=>window.print()}><Printer size={18}/>{t.print}</button><p>{t.printHint}</p></div><h1>{item.name}</h1><div className="qr-print-artwork"><SavedQRImage config={item.config} label={item.name} onReady={()=>setReady(true)}/></div></main>;
}

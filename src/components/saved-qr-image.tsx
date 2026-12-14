"use client";
import { useEffect, useState } from "react";
import type { SavedQRConfig } from "@/domain/qr-library";
import { renderSavedQR } from "@/infrastructure/library/artwork";
import { QrCode } from "lucide-react";
export function SavedQRImage({config,label,onReady}:{config:SavedQRConfig;label:string;onReady?:()=>void}){
  const [url,setUrl]=useState('');
  useEffect(()=>{let disposed=false,href='';setUrl('');renderSavedQR(config).then(a=>{if(disposed)return;href=URL.createObjectURL(new Blob([a.svg],{type:'image/svg+xml'}));setUrl(href);}).catch(()=>{});return()=>{disposed=true;if(href)URL.revokeObjectURL(href);};},[config]);
  return url?<img src={url} alt={label} onLoad={onReady}/>:<QrCode aria-label={label} size={30}/>;
}

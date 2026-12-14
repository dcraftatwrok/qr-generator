import type { CSSProperties } from "react";
import type { PDFPresentation } from "@/domain/pdf-page";
export const pdfPalettes = {
 forest:{primary:"#245c4c",accent:"#c9dbbd",paper:"#f7f7ef",text:"#23382f"},
 ocean:{primary:"#203d79",accent:"#bfdbf4",paper:"#f1f5fb",text:"#23334c"},
 plum:{primary:"#573367",accent:"#ddc9e9",paper:"#f8f3fa",text:"#392341"},
 terracotta:{primary:"#893e2c",accent:"#edb494",paper:"#fff6ec",text:"#482e25"},
 slate:{primary:"#293640",accent:"#bac8ce",paper:"#f3f5f5",text:"#24323b"},
 rose:{primary:"#8b3653",accent:"#edc4d0",paper:"#fff3f5",text:"#502d39"},
} as const;
const fallback='"Noto Sans Thai Variable", "Noto Sans SC Variable", sans-serif';
export const pdfFontFamilies = {
 noto:`"Noto Sans Variable", ${fallback}`,
 sarabun:`"Sarabun", ${fallback}`,
 prompt:`"Prompt", ${fallback}`,
 kanit:`"Kanit", ${fallback}`,
 anuphan:`"Anuphan Variable", ${fallback}`,
 arial:`Arial, ${fallback}`,
 georgia:`Georgia, ${fallback}`,
 courier:`"Courier New", ${fallback}`,
};
export const pdfFontNames = {noto:"Noto Sans",sarabun:"Sarabun",prompt:"Prompt",kanit:"Kanit",anuphan:"Anuphan",arial:"Arial",georgia:"Georgia",courier:"Courier New"};
// Choose readable foreground for user-selected navigation/button backgrounds.
function foreground(hex:string){
 const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
 return .2126*r+.7152*g+.0722*b>.179?"#18252b":"#ffffff";
}
export function pdfAppearance(config:PDFPresentation){
 const palette=pdfPalettes[config.theme],a=config.appearance??{};
 const primary=a.primary??palette.primary,accent=a.accent??palette.accent;
 const text=config.template==="bold"?foreground(primary):palette.text;
 const navigationColor=a.navigationColor??(["bold","split"].includes(config.template)?primary:config.template==="minimal"?"#ffffff":palette.paper);
 const values={primary,accent,headingColor:a.headingColor??text,bodyColor:a.bodyColor??text,navigationColor};
 const style={"--pdf-primary":primary,"--pdf-accent":accent,"--pdf-paper":palette.paper,"--pdf-text":palette.text,"--pdf-on-primary":foreground(primary),"--pdf-on-accent":foreground(accent),
  ...{"--pdf-heading-font":a.headingFont?pdfFontFamilies[a.headingFont]:config.template==="folio"?"Georgia,system-ui,serif":"system-ui,sans-serif"},...(a.bodyFont?{"--pdf-body-font":pdfFontFamilies[a.bodyFont]}:{}),
  ...(a.accent?{"--pdf-button-text":foreground(accent)}:{}),
  ...(a.headingColor?{"--pdf-heading-color":a.headingColor}:{}),...(a.bodyColor?{"--pdf-body-color":a.bodyColor}:{}),
  ...(a.navigationColor?{"--pdf-navigation":a.navigationColor,"--pdf-on-navigation":foreground(a.navigationColor)}:{}),
 } as CSSProperties;
 return {values,style};
}

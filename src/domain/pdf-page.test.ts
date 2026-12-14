import {expect,it} from "vitest";
import {defaultPDFPage,isPDFPageReady,pdfTemplates,pdfThemes,pdfFonts,validPDFBytes,validatePDFPage,PDF_MAX_BYTES} from "./pdf-page";
import {validateConfig} from "./qr-library";
import {defaultQRProperties} from "./qr-properties";
const page={...defaultPDFPage("https://example.com/catalog.pdf"),title:"แคตตาล็อก 你好"};
const config={kind:"pdf",values:{value:"https://example.com/catalog.pdf"},color:"#172b36",shape:"square",size:1024,frame:"none",frameColor:"#164c42",brand:"",caption:""};
it("validates all templates/themes and preserves plain Unicode content",()=>{
 for(const template of pdfTemplates)for(const theme of pdfThemes)expect(validatePDFPage({...page,template,theme}).title).toBe(page.title);
 expect(isPDFPageReady(defaultPDFPage())).toBe(false);
 for(const change of [{title:" "},{title:"x".repeat(121)},{description:"x".repeat(601)},{theme:"url(x)"},{template:"unknown"},{extra:"x"},{source:{type:"url",url:"javascript:alert(1)"}},{source:{type:"url",url:"https://user:pass@example.com"}}])expect(()=>validatePDFPage({...page,...change})).toThrow();
 expect(validatePDFPage({...page,description:"<script>alert(1)</script>\nไทย"}).description).toContain("<script>");
});
it("bounds upload references, uses dynamic mode and keeps legacy PDF links readable",()=>{
 const source={type:"upload" as const,fileId:"11111111-1111-1111-1111-111111111111",name:"catalog.pdf",size:200};
 expect(validatePDFPage({...page,source}).source).toEqual(source);
 for(const change of [{fileId:"../secret"},{name:"bad\nname.pdf"},{size:0},{size:PDF_MAX_BYTES+1},{owner:"other"}])expect(()=>validatePDFPage({...page,source:{...source,...change}})).toThrow();
 expect(validateConfig(config).pdf).toBeUndefined();
 expect(validateConfig({...config,pdf:{...page,source}})).toMatchObject({mode:"dynamic",values:{value:""}});
 expect(()=>validateConfig({...config,kind:"text",pdf:page})).toThrow();
 expect(()=>validateConfig({...config,pdf:page,properties:{...defaultQRProperties(),languages:{enabled:true,rules:[{code:"en",url:"https://example.com"}]}}})).toThrow();
});
it("checks bounded PDF signatures and trailers without claiming content sanitization",()=>{
 expect(validPDFBytes(new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n"))).toBe(true);
 for(const text of ["<html>PDF</html>","%PDF-1.7\ntruncated","xxx%PDF-1.7\n%%EOF"] )expect(validPDFBytes(new TextEncoder().encode(text))).toBe(false);
 expect(validPDFBytes(new Uint8Array(PDF_MAX_BYTES+1))).toBe(false);
});
it("preserves legacy appearance and allowlists persisted custom colors and fonts",()=>{
 expect(validatePDFPage(page)).toEqual(page);
 const appearance={primary:"#AABBCC",accent:"#102030",headingFont:"georgia",bodyFont:"noto",headingColor:"#123456",bodyColor:"#234567",navigationColor:"#000000"};
 const saved=validateConfig({...config,pdf:{...page,appearance}});
 expect(saved.pdf?.appearance).toEqual({...appearance,primary:"#aabbcc"});
 expect(validateConfig(saved)).toEqual(saved);
 for(const font of pdfFonts){
  const savedFont=validateConfig({...config,pdf:{...page,appearance:{headingFont:font,bodyFont:font}}});
  expect(savedFont.pdf?.appearance).toEqual({headingFont:font,bodyFont:font});expect(validateConfig(savedFont)).toEqual(savedFont);
 }
 const reordered=Object.fromEntries(Object.entries(appearance).reverse());
 expect(JSON.stringify(validateConfig({...config,pdf:{...page,appearance:reordered}}))).toBe(JSON.stringify(saved));
 for(const appearance of [null,[],{primary:"red"},{accent:"#123"},{navigationColor:"url(https://evil.test)"},{bodyColor:"#000000;display:none"},{headingFont:"url(x)"},{bodyFont:"Comic Sans"},{extra:"#ffffff"}])expect(()=>validateConfig({...config,pdf:{...page,appearance}})).toThrow();
});
it("validates optional cover metadata with the shared image contract and preserves old pages",()=>{
 const cover={id:'11111111-1111-4111-8111-111111111111',name:'cover.png',size:100};
 expect(validateConfig({...config,pdf:{...page,cover}}).pdf?.cover).toEqual(cover);
 const reordered={size:100,name:'cover.png',id:cover.id};
 expect(JSON.stringify(validatePDFPage({...page,cover:reordered}))).toBe(JSON.stringify(validatePDFPage({...page,cover})));
 expect(validatePDFPage(page).cover).toBeUndefined();
 for(const change of [{id:'../secret'},{size:6000000},{name:'x\ny.png'},{url:'https://evil.test'},{owner:'other'}])expect(()=>validateConfig({...config,pdf:{...page,cover:{...cover,...change}}})).toThrow();
});

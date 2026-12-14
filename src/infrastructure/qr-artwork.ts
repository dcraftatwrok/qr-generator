import { nativeShapes, modulePath, presetSVG } from "@/presentation/qr-decoration-art";
import { validateQRLogo } from "@/domain/qr-decoration";
import { illustratedFrames, isIllustrated, frameQRBox } from "@/domain/illustrated-frames";
import type { QRArtwork, QRRenderer, QRRenderRequest } from "@/application/qr-renderer";
import { normalizeDesign, frameTextColors, type QRDesign } from "@/domain/qr-design";
import { toQRByteString } from "./qr-encoding";

// One scale for preview, saved QR rendering, PNG and SVG exports.
const LOGO_SCALE = 1.4;

const NS = "http://www.w3.org/2000/svg";
const FONT = '"Noto Sans Variable", "Noto Sans Thai Variable", "Noto Sans SC Variable", sans-serif';
const themes = {
  minimal: { background: "#ffffff", ink: "#243740", accent: "#84938e", border: "#dbe1df" },
  boutique: { background: "#164c42", ink: "#fffaf0", accent: "#e2c994", border: "#8fae9c" },
};

function element(tag: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

// Render text once with our local fonts. Embedding this strip makes exports
// portable, including Thai/Chinese, without relying on a recipient's fonts.
// QR modules and the frame remain vectors; only the caption strip is raster.
async function captionStrip(design: QRDesign, ink: string, accent: string, size: number): Promise<string> {
  const text = design.brand + design.caption;
  if (text) {
    await Promise.all(["Noto Sans Variable", "Noto Sans Thai Variable", "Noto Sans SC Variable"].map(family =>
      document.fonts.load(`500 40px "${family}"`, text),
    ));
  }
  const canvas = document.createElement("canvas");
  const scale = Math.max(1, size / 1024);
  canvas.width = 864 * scale; canvas.height = 160 * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(scale, scale);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const draw = (value: string, y: number, fontSize: number, color: string) => {
    ctx.font = `500 ${fontSize}px ${FONT}`;
    while (ctx.measureText(value).width > 824 && fontSize > 12) {
      fontSize -= 1; ctx.font = `500 ${fontSize}px ${FONT}`;
    }
    ctx.fillStyle = color; ctx.fillText(value, 432, y);
  };
  if (design.brand && design.caption) {
    draw(design.brand, 42, 29, accent);
    draw(design.caption, 103, 40, ink);
  } else {
    draw(design.caption || design.brand, 79, 40, ink);
  }
  return canvas.toDataURL("image/png");
}

async function render({ payload, color, shape, logo: inputLogo, size, design: input }: QRRenderRequest): Promise<QRArtwork> {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Invalid QR color");
  const design = normalizeDesign(input);
  const logo=validateQRLogo(inputLogo);
  const decorated=!nativeShapes.includes(shape) || shape === "dots";
  const logoSource=logo?.type === "upload" ? logo.data : logo?.type === "preset" ? `data:image/svg+xml;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(presetSVG(logo.id))))}` : undefined;
  // Generate at the final QR area's pixel size to keep modules on pixel edges.
  // Scaling a full-size QR down into a frame can blur dense codes at 512 px.
  const illustrated = isIllustrated(design.frame);
  const box = illustrated ? frameQRBox(design.frame) : { x: 112, y: 54, size: 800 };
  const qrSize = design.frame === "none" ? size : size * box.size / 1024;
  const { default: QR } = await import("qr-code-styling");
  const qr = new QR({
    width: qrSize, height: qrSize, type: "svg", data: toQRByteString(payload),
    margin: Math.ceil(qrSize * .1), qrOptions: { errorCorrectionLevel: logo || decorated ? "H" : "M", mode: "Byte" },
    image: decorated ? undefined : logoSource, imageOptions: { hideBackgroundDots:true, imageSize:.22 * LOGO_SCALE ** 2, margin:4, saveAsBlob:true },
    dotsOptions: { color, type: nativeShapes.includes(shape) ? shape as "square" : "square" }, cornersSquareOptions: { color, type: "square" },
    cornersDotOptions: { color, type: "square" }, backgroundOptions: { color: "#ffffff" },
  });
  // Version-pinned adapter boundary: 1.9.2 exposes the encoder as _qr.
  // Use its module count to reserve at least four white modules per side,
  // while giving dense codes the largest whole-pixel modules that will fit.
  // Keep the export/decoder regressions when upgrading the vendor package.
  const modules = qr._qr?.getModuleCount();
  if (!modules) throw new Error("QR module count unavailable");
  const modulePixels = Math.floor(qrSize / (modules + 8));
  if (modulePixels < 1) throw new Error("QR output too small");
  qr.update({ margin: Math.floor((qrSize - modules * modulePixels) / 2) });
  const blob = await qr.getRawData("svg");
  if (!(blob instanceof Blob)) throw new Error("Missing QR image");
  let source = await blob.text();
  if(decorated){
    const margin=Math.floor((qrSize-modules*modulePixels)/2);
    const svg=element("svg",{width:qrSize,height:qrSize,viewBox:`0 0 ${qrSize} ${qrSize}`});
    svg.append(element("rect",{width:qrSize,height:qrSize,fill:"white"}));
    const encoder=qr._qr!;
    const protectedCells=new Set<string>();
    // Preserve every alignment pattern, including those in high QR versions.
    for(let r=2;r<modules-2;r++)for(let c=2;c<modules-2;c++){
      let alignment=true;
      for(let dr=-2;dr<=2&&alignment;dr++)for(let dc=-2;dc<=2;dc++){
        const dark=Math.max(Math.abs(dr),Math.abs(dc))===2 || dr===0&&dc===0;
        if(encoder.isDark(r+dr,c+dc)!==dark){alignment=false;break;}
      }
      if(alignment)for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++)protectedCells.add(`${r+dr}:${c+dc}`);
    }
    for(let r=0;r<modules;r++)for(let c=0;c<modules;c++)if(encoder.isDark(r,c)){
      const functional=r<=8&&c<=8 || r<=8&&c>=modules-8 || r>=modules-8&&c<=8
        || r===6 || c===6
        || modules>=45&&(r<6&&c>=modules-11 || c<6&&r>=modules-11)
        || protectedCells.has(`${r}:${c}`);
      svg.append(element("path",{d:modulePath(functional?"square":shape,r,c),fill:color,transform:`translate(${margin+c*modulePixels} ${margin+r*modulePixels}) scale(${modulePixels})`}));
    }
    if(logoSource){
      const edge=Math.floor(modules*.18 * LOGO_SCALE)*modulePixels,at=(qrSize-edge)/2;
      svg.append(element("rect",{x:at-3,y:at-3,width:edge+6,height:edge+6,rx:3,fill:"white"}));
      // Rasterize trusted presets too so standalone SVG has no nested SVG/image dependency.
      const img=new Image();img.src=logoSource;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=canvas.height=96;
      canvas.getContext("2d")!.drawImage(img,0,0,96,96);
      svg.append(element("image",{x:at,y:at,width:edge,height:edge,href:canvas.toDataURL("image/png")}));
    }
    source=new XMLSerializer().serializeToString(svg);
  }
  if (design.frame === "none") return { svg: source, size };
  const baseTheme = themes[design.frame as keyof typeof themes] ?? themes.minimal;
  const theme = design.frame === "boutique" && design.frameColor !== "#164c42"
    ? { background: design.frameColor!, ...frameTextColors(design.frameColor!) } : baseTheme;
  const svg = element("svg", { width: size, height: size, viewBox: "0 0 1024 1024" });
  svg.append(element("rect", { width: 1024, height: 1024, fill: theme.background }));
  if (!illustrated) svg.append(element("rect", { x: 20, y: 20, width: 984, height: 984, rx: 24, fill: "none", stroke: theme.border, "stroke-width": 2 }));
  if (design.frame === "boutique") {
    svg.append(element("path", { d: "M40 116V40H116 M908 40H984V116 M40 908V984H116 M908 984H984V908", stroke: theme.accent, "stroke-width": 3, fill: "none" }));
  }
  if (illustrated) {
    const group = element("g", { fill: "white", stroke: color, "stroke-width": 18, "stroke-linejoin": "round", "stroke-linecap": "round" });
    for (const ornament of illustratedFrames[design.frame]) group.append(element(ornament.tag, ornament.attrs));
    svg.append(group);
  }
  // Only parse SVG produced by our QR adapter. User strings never become markup.
  const qrSvg = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
  qrSvg.setAttribute("x", String(box.x)); qrSvg.setAttribute("y", String(box.y));
  qrSvg.setAttribute("viewBox", `0 0 ${qrSize} ${qrSize}`);
  qrSvg.setAttribute("width", String(box.size)); qrSvg.setAttribute("height", String(box.size));
  if (!illustrated) svg.append(element("rect", { x: 110, y: 52, width: 804, height: 804, rx: 14, fill: "white" }));
  svg.append(qrSvg);
  svg.append(element("path", { d: "M464 867H560", stroke: theme.accent, "stroke-width": 3 }));
  const strip = await captionStrip(design, theme.ink, theme.accent, size);
  svg.append(element("image", { x: 80, y: 865, width: 864, height: 160, href: strip }));
  return { svg: new XMLSerializer().serializeToString(svg), size };
}

export const browserQRRenderer: QRRenderer = { render };

export async function artworkBlob(artwork: QRArtwork, extension: "png" | "svg"): Promise<Blob> {
  const svg = new Blob([artwork.svg], { type: "image/svg+xml" });
  if (extension === "svg") return svg;
  const href = URL.createObjectURL(svg);
  try {
    const img = new Image(); img.src = href;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = artwork.size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, artwork.size, artwork.size);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png"));
  } finally { URL.revokeObjectURL(href); }
}

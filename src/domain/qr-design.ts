export const frameIds = ["none", "envelope", "placard", "hand", "sketch", "beer", "scooter", "coffee", "minimal", "boutique"] as const;
export type FrameId = (typeof frameIds)[number];
export type QRDesign = { frame: FrameId; brand: string; caption: string; frameColor?: string };
export const BRAND_LIMIT = 28;
export const CAPTION_LIMIT = 40;

// Decorations are separate from QR content. Bound input even outside the UI.
export function designText(value: string, limit: number): string {
  return Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")).slice(0, limit).join("");
}

export function normalizeDesign(design: QRDesign): QRDesign {
  return {
    frame: frameIds.includes(design.frame) ? design.frame : "none",
    brand: designText(design.brand, BRAND_LIMIT).trim(),
    frameColor: /^#[0-9a-f]{6}$/i.test(design.frameColor ?? "") ? design.frameColor : "#164c42",
    caption: designText(design.caption, CAPTION_LIMIT).trim(),
  };
}

export const frameColors = ["#164c42", "#172b36", "#49325c", "#763c43", "#69533d", "#f0e6d4"] as const;
export function frameTextColors(color: string) {
  const channels = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  return luminance > .18 ? { ink: "#172b36", accent: "#172b36", border: "#172b36" } : { ink: "#ffffff", accent: "#ffffff", border: "#ffffff" };
}

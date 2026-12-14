import type { Locale } from "./messages";
import type { FrameId } from "@/domain/qr-design";

type DesignMessages = {
  frameColor: string; customColor: string; heading: string; help: string; collection: string; selected: string;
  names: Record<FrameId, string>; descriptions: Record<FrameId, string>;
  brand: string; brandPlaceholder: string; caption: string; defaultCaption: string;
  note: string; artwork: string; svgNote: string;
};
export const designMessages: Record<Locale, DesignMessages> = {
  th: {
    frameColor: "สีกรอบ", customColor: "เลือกสีเอง",
    heading: "ดีไซน์ที่ใช่ สำหรับธุรกิจคุณ", help: "เพิ่มกรอบและข้อความ ให้ทุกจุดสัมผัสดูเป็นแบรนด์เดียวกัน",
    collection: "BUSINESS COLLECTION", selected: "เลือกแล้ว",
    names: { envelope: "ซองจดหมาย", placard: "ป้ายตั้ง", hand: "ป้ายบนมือ", sketch: "เส้นสเก็ตช์", beer: "แก้วเบียร์", scooter: "สกู๊ตเตอร์", coffee: "กาแฟ", none: "ไม่มีกรอบ", minimal: "Minimal", boutique: "Boutique" },
    descriptions: { envelope: "", placard: "", hand: "", sketch: "", beer: "", scooter: "", coffee: "", none: "เฉพาะ QR", minimal: "เรียบหรู สบายตา", boutique: "คลาสสิก เลือกสีได้" },
    brand: "ชื่อธุรกิจ", brandPlaceholder: "เช่น ATELIER & CO.", caption: "ข้อความใต้ QR", defaultCaption: "สแกนเพื่อค้นพบสิ่งพิเศษ",
    note: "กรอบและข้อความจะติดไปกับไฟล์ดาวน์โหลด โดยไม่เปลี่ยนข้อมูลใน QR",
    artwork: "พร้อมกรอบและข้อความ", svgNote: "QR เวกเตอร์ · ข้อความเป็นภาพ",
  },
  en: {
    frameColor: "Frame color", customColor: "Custom color",
    heading: "A finishing touch for your business", help: "Bring your brand to every scan with a frame and a message.",
    collection: "BUSINESS COLLECTION", selected: "Selected",
    names: { envelope: "Envelope", placard: "Stand", hand: "Serving hand", sketch: "Sketch", beer: "Beer mug", scooter: "Scooter", coffee: "Coffee", none: "No frame", minimal: "Minimal", boutique: "Boutique" },
    descriptions: { envelope: "", placard: "", hand: "", sketch: "", beer: "", scooter: "", coffee: "", none: "Just the QR", minimal: "Clean & understated", boutique: "Classic, in your color" },
    brand: "Business name", brandPlaceholder: "e.g. ATELIER & CO.", caption: "Message below QR", defaultCaption: "Scan to discover more",
    note: "Your frame and message are included in downloads. The QR content stays the same.",
    artwork: "Frame and message included", svgNote: "Vector QR · image caption",
  },
  "zh-CN": {
    frameColor: "边框颜色", customColor: "自选颜色",
    heading: "为您的品牌增添质感", help: "精选边框与专属文字，让每一次扫码都展现品牌风格。",
    collection: "商务精选", selected: "已选择",
    names: { envelope: "信封", placard: "立牌", hand: "手托牌", sketch: "素描", beer: "啤酒杯", scooter: "踏板车", coffee: "咖啡", none: "无边框", minimal: "Minimal", boutique: "Boutique" },
    descriptions: { envelope: "", placard: "", hand: "", sketch: "", beer: "", scooter: "", coffee: "", none: "仅二维码", minimal: "简约雅致", boutique: "经典自选色" },
    brand: "商家名称", brandPlaceholder: "例如 ATELIER & CO.", caption: "二维码下方文字", defaultCaption: "扫码发现更多精彩",
    note: "下载文件包含边框和文字，不会改变二维码中的内容。",
    artwork: "包含边框和文字", svgNote: "矢量二维码 · 图片文字",
  },
};

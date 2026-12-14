import type { Locale } from "./messages";
export const accessMessages: Record<Locale, { hint: string; locked: string; heading: (type: string) => string; detail: string; close: string; continue: (type: string) => string }> = {
  th: { hint: "เว็บไซต์และข้อความใช้ได้ทันที · ประเภทอื่นเข้าสู่ระบบก่อน", locked: "เข้าสู่ระบบเพื่อใช้งาน", heading: type => `สร้าง QR สำหรับ ${type}`, detail: "เข้าสู่ระบบเพื่อใช้ประเภทนี้และประเภทอื่น ๆ แล้วกลับมาสร้าง QR ต่อได้เลย", close: "ปิด", continue: type => `เข้าสู่ระบบแล้วกลับไปสร้าง QR สำหรับ ${type}` },
  en: { hint: "Website and text are ready to use · Sign in for other types", locked: "Sign in to use", heading: type => `Create a QR code for ${type}`, detail: "Sign in to use this and other types, then come right back to your QR code.", close: "Close", continue: type => `Sign in to continue creating a ${type} QR code` },
  "zh-CN": { hint: "网站和文字可直接使用 · 其他类型需登录", locked: "登录后使用", heading: type => `创建${type}二维码`, detail: "登录后即可使用此类型和其他类型，并返回继续创建二维码。", close: "关闭", continue: type => `登录后继续创建${type}二维码` },
};

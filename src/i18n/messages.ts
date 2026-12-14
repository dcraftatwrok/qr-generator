import type { PayloadError } from "@/domain/qr-payload";
import type { qrColors } from "@/presentation/qr-colors";

export const locales = ["th", "en", "zh-CN"] as const;
export type Locale = (typeof locales)[number];
export function isLocale(value: string): value is Locale {
  return locales.some(locale => locale === value);
}

export const localeNames: Record<Locale, string> = {
  th: "ไทย", en: "English", "zh-CN": "简体中文",
};

const th = {
  pageTitle: "QR Studio — สร้าง QR ในแบบของคุณ",
  description: "สร้าง QR สำหรับเว็บไซต์และข้อความ ปรับสีและดาวน์โหลดได้ทันที",
  home: "QR Studio หน้าหลัก", language: "ภาษา", login: "เข้าสู่ระบบ", loginUnavailable: "ระบบสมาชิกยังไม่เปิดให้ใช้งาน คุณสามารถสร้างและดาวน์โหลด QR ได้เลย", close: "ปิด",
  tools: "เครื่องมือ", createQR: "สร้าง QR Code", eyebrow: "ไอเดียเล็ก ๆ เชื่อมต่อได้ไม่สิ้นสุด",
  headline: "ทุกไอเดีย เริ่มที่การสแกน",
  intro: "เปลี่ยนลิงก์และข้อความให้เป็น QR ที่เป็นคุณ พร้อมใช้งานในไม่กี่คลิก",
  staticBadge: "Static QR", settings: "ตั้งค่า QR", typeHeading: "เลือกสิ่งที่อยากแชร์",
  typeHelp: "เริ่มต้นจากประเภทข้อมูลของคุณ", typeGroup: "ประเภท QR",
  website: "เว็บไซต์", websiteHelp: "เชื่อมต่อไปยังลิงก์", text: "ข้อความ", textHelp: "แชร์ข้อความของคุณ",
  urlLabel: "ลิงก์เว็บไซต์", textLabel: "ข้อความของคุณ", required: "จำเป็น",
  textPlaceholder: "พิมพ์ข้อความที่อยากให้คนอ่านเมื่อสแกน…",
  urlHelp: "ใส่ลิงก์เต็ม รวม https:// เพื่อให้เปิดเว็บไซต์ได้ถูกต้อง",
  payloadHelp: "รองรับไทย อังกฤษ จีน อีโมจิ และขึ้นบรรทัดใหม่ · สูงสุด 800 ไบต์",
  styleHeading: "เติมสไตล์ของคุณ", styleHelp: "เรียบง่าย ชัดเจน และสแกนได้ง่าย",
  color: "สี QR Code", customColor: "เลือกสีเอง", shape: "รูปแบบจุด", square: "เหลี่ยม", rounded: "มน", size: "ขนาดไฟล์ PNG",
  privacy: "ข้อมูลของคุณอยู่ในเบราว์เซอร์", privacyHelp: "สร้างและดาวน์โหลดได้โดยไม่ต้องสมัครสมาชิก",
  preview: "ตัวอย่าง QR", previewHeading: "ตัวอย่างของคุณ", live: "อัปเดตทันที",
  enterData: "กรอกข้อมูลเพื่อดูตัวอย่าง", generating: "กำลังสร้าง QR…",
  renderError: "สร้าง QR ไม่สำเร็จ ลองลดความยาวข้อมูลหรือโหลดหน้าใหม่",
  scan: "เปิดกล้อง แล้วลองสแกนดู", exportHeading: "พร้อมไปกับทุกไอเดีย", whiteBackground: "พื้นหลังสีขาว",
  downloadPNG: "ดาวน์โหลด PNG", downloadSVG: "ดาวน์โหลด SVG", vector: "เวกเตอร์คมชัดทุกขนาด",
  preparing: "กำลังเตรียมไฟล์…", downloadedPNG: "ดาวน์โหลด PNG แล้ว ลองสแกนก่อนนำไปใช้จริง",
  downloadedSVG: "ดาวน์โหลด SVG แล้ว ลองสแกนก่อนนำไปใช้จริง", downloadError: "ดาวน์โหลดไม่สำเร็จ กรุณาลองอีกครั้ง",
  reset: "เริ่มต้นใหม่", staticHeading: "รู้จัก Static QR",
  staticHelp: "ข้อมูลจะอยู่ในภาพ QR โดยตรง ถ้าเปลี่ยนลิงก์หรือข้อความ ต้องสร้างและดาวน์โหลด QR ใหม่",
  footer: "สร้าง เชื่อมต่อ แชร์", footerNote: "เพื่อไอเดียถัดไปของคุณ",
};

type Messages = { [K in keyof typeof th]: string } & {
  errors: Record<PayloadError, string>;
  colors: Record<(typeof qrColors)[number]["id"], string>;
};

export const messages: Record<Locale, Messages> = {
  th: {
    ...th,
    colors: { ink: "สีหมึกดำ", purple: "สีม่วง", blue: "สีน้ำเงิน", green: "สีเขียว" },
    errors: {
      urlRequired: "ใส่ URL เว็บไซต์เพื่อสร้าง QR", textRequired: "ใส่ข้อความเพื่อสร้าง QR",
      urlFormat: "ใช้ URL ที่ขึ้นต้นด้วย https:// หรือ http:// และไม่มีช่องว่าง",
      urlCredentials: "ใช้ URL เว็บไซต์ที่ไม่มีชื่อผู้ใช้หรือรหัสผ่านฝังอยู่",
      urlInvalid: "URL ไม่ถูกต้อง ลองตรวจชื่อเว็บไซต์อีกครั้ง", tooLong: "ข้อมูลยาวเกินไป กรุณาย่อให้ไม่เกิน 800 ไบต์",
    },
  },
  en: {
    pageTitle: "QR Studio — Make your own QR code",
    description: "Create QR codes for websites and text. Choose a color and download instantly.",
    home: "QR Studio home", language: "Language", login: "Log in", loginUnavailable: "Accounts are not available yet. You can create and download QR codes now.", close: "Close",
    tools: "Tools", createQR: "Create QR code", eyebrow: "SMALL CODE. BIG POSSIBILITIES.",
    headline: "Every idea starts with a scan",
    intro: "Turn links and text into your own QR code, ready to share in a few clicks.",
    staticBadge: "Static QR", settings: "QR settings", typeHeading: "Choose what to share",
    typeHelp: "Start with your content type", typeGroup: "QR type",
    website: "Website", websiteHelp: "Link to a website", text: "Text", textHelp: "Share your message",
    urlLabel: "Website URL", textLabel: "Your text", required: "Required",
    textPlaceholder: "Write what you want people to read when they scan…",
    urlHelp: "Enter the full link, including https://, so the website opens correctly.",
    payloadHelp: "Thai, English, Chinese, emoji and line breaks · Up to 800 bytes",
    styleHeading: "Make it your own", styleHelp: "Simple, clear and easy to scan",
    color: "QR color", customColor: "Custom color", shape: "Dot style", square: "Square", rounded: "Rounded", size: "PNG size",
    privacy: "Your data stays in your browser", privacyHelp: "Create and download without an account",
    preview: "QR preview", previewHeading: "Your preview", live: "LIVE",
    enterData: "Enter content to see a preview", generating: "Creating QR code…",
    renderError: "Could not create the QR code. Try shorter content or reload the page.",
    scan: "Open your camera and try a scan", exportHeading: "Ready for your next idea", whiteBackground: "White background",
    downloadPNG: "Download PNG", downloadSVG: "Download SVG", vector: "Sharp at any size",
    preparing: "Preparing your file…", downloadedPNG: "PNG downloaded. Try scanning it before use.",
    downloadedSVG: "SVG downloaded. Try scanning it before use.", downloadError: "Download failed. Please try again.",
    reset: "Start over", staticHeading: "About Static QR",
    staticHelp: "The QR image contains your data directly. If you change the link or text, create and download a new QR code.",
    footer: "Create. Connect. Share.", footerNote: "Made for your next idea.",
    colors: { ink: "Ink black", purple: "Purple", blue: "Blue", green: "Green" },
    errors: {
      urlRequired: "Enter a website URL to create a QR code.", textRequired: "Enter text to create a QR code.",
      urlFormat: "Use a URL starting with https:// or http:// without spaces.",
      urlCredentials: "Use a website URL without an embedded username or password.",
      urlInvalid: "Invalid URL. Check the website address.", tooLong: "Content is too long. Keep it within 800 bytes.",
    },
  },
  "zh-CN": {
    pageTitle: "QR Studio — 创建专属二维码",
    description: "为网站和文字生成二维码，自定义颜色并立即下载。",
    home: "QR Studio 首页", language: "语言", login: "登录", loginUnavailable: "账号功能暂未开放，你可以直接创建和下载二维码。", close: "关闭",
    tools: "工具", createQR: "生成二维码", eyebrow: "小小二维码，无限可能",
    headline: "每个创意，从扫码开始",
    intro: "将链接和文字变成专属二维码，轻松创建，即刻分享。",
    staticBadge: "静态二维码", settings: "二维码设置", typeHeading: "选择分享内容",
    typeHelp: "从选择内容类型开始", typeGroup: "二维码类型",
    website: "网站", websiteHelp: "打开网站链接", text: "文字", textHelp: "分享你的文字",
    urlLabel: "网站链接", textLabel: "你的文字", required: "必填",
    textPlaceholder: "输入扫码后希望展示的文字…",
    urlHelp: "请输入包含 https:// 的完整链接，确保网站能够正确打开。",
    payloadHelp: "支持泰文、英文、中文、表情和换行 · 最多 800 字节",
    styleHeading: "打造专属风格", styleHelp: "简洁清晰，轻松扫码",
    color: "二维码颜色", customColor: "自定义颜色", shape: "码点样式", square: "方形", rounded: "圆角", size: "PNG 尺寸",
    privacy: "你的数据仅保留在浏览器中", privacyHelp: "无需注册，即可生成和下载",
    preview: "二维码预览", previewHeading: "你的预览", live: "实时预览",
    enterData: "输入内容以查看预览", generating: "正在生成二维码…",
    renderError: "无法生成二维码，请缩短内容或刷新页面。",
    scan: "打开相机，试着扫一扫", exportHeading: "让创意随时出发", whiteBackground: "白色背景",
    downloadPNG: "下载 PNG", downloadSVG: "下载 SVG", vector: "任意尺寸，始终清晰",
    preparing: "正在准备文件…", downloadedPNG: "PNG 已下载，使用前请先扫码测试。",
    downloadedSVG: "SVG 已下载，使用前请先扫码测试。", downloadError: "下载失败，请重试。",
    reset: "重新开始", staticHeading: "关于静态二维码",
    staticHelp: "数据直接存储在二维码图片中。更改链接或文字后，需要重新生成并下载二维码。",
    footer: "创建 · 连接 · 分享", footerNote: "为你的下一个创意而生",
    colors: { ink: "墨黑色", purple: "紫色", blue: "蓝色", green: "绿色" },
    errors: {
      urlRequired: "请输入网站链接以生成二维码。", textRequired: "请输入文字以生成二维码。",
      urlFormat: "链接必须以 https:// 或 http:// 开头，且不能包含空格。",
      urlCredentials: "请使用不包含用户名或密码的网站链接。",
      urlInvalid: "链接无效，请检查网站地址。", tooLong: "内容过长，请缩短至 800 字节以内。",
    },
  },
};

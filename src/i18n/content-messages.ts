import type { ContentKind } from "@/domain/qr-content";
import type { Locale } from "./messages";
const th = {
  previous: "ประเภทก่อนหน้า", next: "ประเภทถัดไป", browse: "เลื่อนเพื่อดูประเภทเพิ่มเติม", link: "ลิงก์", optional: "ไม่บังคับ",
  linkHelp: "ใส่ลิงก์ https:// ของไฟล์หรือหน้าที่มีอยู่แล้ว ผู้สแกนจะเปิดลิงก์นี้โดยตรง",
  wifiHelp: "สแกนเพื่อเชื่อมต่อเครือข่าย Wi-Fi รหัสผ่านจะรวมอยู่ใน QR นี้",
  cardHelp: "บันทึกรายชื่อลงโทรศัพท์จากข้อมูลใน QR",
  messageHelp: "สแกนเพื่อเปิดแอปพร้อมข้อความ ผู้สแกนเป็นผู้กดส่งเอง",
  barcodeHelp: "รูปแบบ QR Code · ใส่ข้อความหรือข้อมูลที่ต้องการเข้ารหัส",
  firstName: "ชื่อ", lastName: "นามสกุล", company: "บริษัท", phone: "หมายเลขโทรศัพท์", email: "อีเมล", website: "เว็บไซต์",
  ssid: "ชื่อเครือข่าย (SSID)", security: "ความปลอดภัย", password: "รหัสผ่าน Wi-Fi", hidden: "เครือข่ายซ่อนชื่อ", open: "ไม่มีรหัสผ่าน", subject: "หัวข้อ", body: "ข้อความ", data: "ข้อมูลบาร์โค้ด",
  phoneHelp: "ใส่รหัสประเทศ เช่น +66812345678", selected: "เลือกแล้ว",
};
type Copy = { [K in keyof typeof th]: string } & { labels: Record<ContentKind, string>; errors: Record<"requiredFields" | "invalidPhone" | "invalidEmail" | "invalidWifi" | "invalidField", string> };
export const contentMessages: Record<Locale, Copy> = {
  th: { ...th, labels: { url: "เว็บไซต์", text: "ข้อความ", pdf: "PDF", image: "รูปภาพ", vcardPlus: "vCard Plus", video: "วิดีโอ", links: "รายการลิงก์", vcard: "vCard", whatsapp: "WhatsApp", social: "สังคมออนไลน์", wifi: "Wi-Fi", mp3: "MP3", email: "อีเมล", business: "ธุรกิจ", coupon: "คูปอง", app: "แอป", landing: "แลนดิ้งเพจ", product: "ผลิตภัณฑ์", menu: "เมนู", feedback: "ผลตอบรับ", sms: "SMS", playlist: "เพลย์ลิสต์", barcode: "บาร์โค้ด 2D" }, errors: { requiredFields: "กรอกข้อมูลที่จำเป็นให้ครบ", invalidPhone: "กรอกหมายเลขโทรศัพท์ให้ถูกต้อง พร้อมรหัสประเทศสำหรับ WhatsApp และ SMS", invalidEmail: "กรอกอีเมลให้ถูกต้อง", invalidWifi: "ชื่อเครือข่ายไม่เกิน 32 ไบต์ · รหัส WPA 8–63 ตัว หรือ 64 ตัวเลขฐานสิบหก · WEP 5/13 ตัว หรือ 10/26 ตัวเลขฐานสิบหก", invalidField: "ข้อมูลบรรทัดเดียวต้องไม่มีการขึ้นบรรทัดใหม่หรืออักขระควบคุม" } },
  en: {
    previous: "Previous types", next: "Next types", browse: "Scroll to explore more types", link: "Link to", optional: "Optional",
    linkHelp: "Paste the https:// link to an existing file or page. Scanning opens this link directly.", wifiHelp: "Scan to join Wi-Fi. The password is included in this QR code.", cardHelp: "Save a contact on a phone using the details in this QR code.", messageHelp: "Open the app with a draft message. The person scanning chooses whether to send it.", barcodeHelp: "QR Code format · Enter the text or data you want to encode.",
    firstName: "First name", lastName: "Last name", company: "Company", phone: "Phone number", email: "Email", website: "Website", ssid: "Network name (SSID)", security: "Security", password: "Wi-Fi password", hidden: "Hidden network", open: "No password", subject: "Subject", body: "Message", data: "Barcode data", phoneHelp: "Include country code, e.g. +66812345678", selected: "Selected",
    labels: { url: "Website", text: "Text", pdf: "PDF", image: "Images", vcardPlus: "vCard Plus", video: "Video", links: "Link list", vcard: "vCard", whatsapp: "WhatsApp", social: "Social media", wifi: "Wi-Fi", mp3: "MP3", email: "Email", business: "Business", coupon: "Coupon", app: "App", landing: "Landing page", product: "Product", menu: "Menu", feedback: "Feedback", sms: "SMS", playlist: "Playlist", barcode: "2D barcode" },
    errors: { requiredFields: "Complete the required fields.", invalidPhone: "Enter a valid phone number, including country code for WhatsApp and SMS.", invalidEmail: "Enter a valid email address.", invalidWifi: "SSID: up to 32 bytes. WPA: 8–63 characters or 64 hex digits. WEP: 5/13 ASCII characters or 10/26 hex digits.", invalidField: "Single-line fields cannot contain line breaks or control characters." },
  },
  "zh-CN": {
    previous: "上一组类型", next: "下一组类型", browse: "滑动查看更多类型", link: "链接：", optional: "选填",
    linkHelp: "输入已有文件或页面的 https:// 链接，扫码将直接打开该链接。", wifiHelp: "扫码连接 Wi-Fi，密码将包含在二维码中。", cardHelp: "通过二维码中的信息将联系人保存到手机。", messageHelp: "打开应用并填入消息，由扫码者确认发送。", barcodeHelp: "QR Code 格式 · 输入要编码的文字或数据。",
    firstName: "名字", lastName: "姓氏", company: "公司", phone: "电话号码", email: "电子邮箱", website: "网站", ssid: "网络名称 (SSID)", security: "加密方式", password: "Wi-Fi 密码", hidden: "隐藏网络", open: "无密码", subject: "主题", body: "消息", data: "条码数据", phoneHelp: "包含国家代码，例如 +66812345678", selected: "已选择",
    labels: { url: "网站", text: "文字", pdf: "PDF", image: "图片", vcardPlus: "vCard Plus", video: "视频", links: "链接列表", vcard: "vCard", whatsapp: "WhatsApp", social: "社交媒体", wifi: "Wi-Fi", mp3: "MP3", email: "电子邮箱", business: "商家", coupon: "优惠券", app: "应用", landing: "落地页", product: "产品", menu: "菜单", feedback: "反馈", sms: "短信", playlist: "播放列表", barcode: "二维条码" },
    errors: { requiredFields: "请填写必填信息。", invalidPhone: "请输入有效电话号码，WhatsApp 和短信需包含国家代码。", invalidEmail: "请输入有效的电子邮箱。", invalidWifi: "网络名称最多 32 字节；WPA 密码为 8–63 字符或 64 位十六进制；WEP 为 5/13 ASCII 字符或 10/26 位十六进制。", invalidField: "单行字段不能包含换行或控制字符。" },
  },
};

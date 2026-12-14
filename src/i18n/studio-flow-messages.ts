import type { Locale } from "./messages";

const th = {
  steps: ["ประเภท QR", "เนื้อหา", "ดีไซน์ QR"],
  titles: ["เลือกประเภท QR Code", "กรอกเนื้อหาของ QR", "ออกแบบ QR ของคุณ"],
  hints: ["เลือกประเภทที่เหมาะกับข้อมูลของคุณ", "ตั้งชื่อและกรอกข้อมูล ดูตัวอย่างได้ทางด้านขวา", "ปรับแต่งรูปลักษณ์ แล้วบันทึกไว้จัดการในคิวอาร์โค้ดของฉัน"],
  back: "ย้อนกลับ", next: "ถัดไป", navigation: "ขั้นตอนสร้าง QR", contentPreview: "ตัวอย่างเนื้อหา",
  basic: "ข้อมูลพื้นฐาน", empty: "กรอกข้อมูลให้ครบ แล้วดูตัวอย่างเนื้อหาของคุณที่นี่",
  scanOpensWebsite: "สแกนแล้วเปิดเว็บไซต์นี้", openWebsite: "เปิดเว็บไซต์", openWebsiteNewTab: "เปิดเว็บไซต์ในแท็บใหม่",
  choose: "เลือกประเภท QR เพื่อเริ่มเพิ่มเนื้อหา", linkPreview: "แสดงข้อมูลลิงก์ปลายทาง ไม่ใช่ภาพเว็บไซต์จริง",
  dataPreview: "ตัวอย่างข้อมูล · หน้าจอจริงขึ้นอยู่กับแอปที่ใช้สแกน", opens: "ลิงก์ที่จะเปิดเมื่อสแกน", content: "เนื้อหา",
  nameHint: "ใช้ชื่อนี้เพื่อค้นหาและจัดการ QR ของคุณ", complete: "กรอกชื่อและข้อมูลที่ถูกต้องก่อนออกแบบ QR", editContent: "แก้ไขเนื้อหา",
  typeSummary: "ประเภทที่เลือก", network: "เชื่อมต่อเครือข่าย", protected: "มีรหัสผ่าน", contact: "ข้อมูลติดต่อ",
};
type FlowMessages = Omit<typeof th, "steps" | "titles" | "hints"> & { steps: string[]; titles: string[]; hints: string[] };
export const studioFlowMessages: Record<Locale, FlowMessages> = {
  th,
  en: {
    steps: ["QR type", "Content", "QR design"], titles: ["Choose a QR Code type", "Add your QR content", "Design your QR code"],
    hints: ["Choose the right type for your information", "Name your QR and add details. Preview them on the right", "Customize the artwork, then save it to manage in My QR codes"],
    back: "Back", next: "Next", navigation: "Create QR steps", contentPreview: "Content preview", basic: "Basic information",
    empty: "Complete the details to preview your content here", choose: "Choose a QR type to start adding content",
    scanOpensWebsite: "Scan to open this website", openWebsite: "Open website", openWebsiteNewTab: "Open website in a new tab",
    linkPreview: "Destination link details, not a live website preview", dataPreview: "Data preview · The scanning app determines the actual screen",
    opens: "Link opened after scanning", content: "Content", nameHint: "Use this name to find and manage your QR code",
    complete: "Enter a name and valid content before designing your QR", editContent: "Edit content", typeSummary: "Selected type",
    network: "Join network", protected: "Password protected", contact: "Contact details",
  },
  "zh-CN": {
    steps: ["二维码类型", "内容", "二维码设计"], titles: ["选择二维码类型", "填写二维码内容", "设计您的二维码"],
    hints: ["选择适合您信息的类型", "为二维码命名并填写信息，在右侧查看预览", "自定义外观，然后保存到我的二维码进行管理"],
    back: "上一步", next: "下一步", navigation: "创建二维码步骤", contentPreview: "内容预览", basic: "基本信息",
    empty: "填写完整信息后，即可在此预览内容", choose: "选择二维码类型以开始添加内容",
    scanOpensWebsite: "扫码后打开此网站", openWebsite: "打开网站", openWebsiteNewTab: "在新标签页中打开网站",
    linkPreview: "显示目标链接信息，并非网站的实时预览", dataPreview: "数据预览 · 实际界面取决于扫码应用",
    opens: "扫码后打开的链接", content: "内容", nameHint: "使用此名称查找和管理二维码", complete: "填写名称和有效内容后再设计二维码",
    editContent: "编辑内容", typeSummary: "已选类型", network: "连接网络", protected: "受密码保护", contact: "联系信息",
  },
};

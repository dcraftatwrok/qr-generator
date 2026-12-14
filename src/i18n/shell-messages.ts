import type { Locale } from "./messages";
export const shellMessages: Record<Locale, { create: string; navigation: string; collapse: string; expand: string; open: string; close: string; member: string }> = {
  th: { create: "สร้าง QR ใหม่", navigation: "เมนูหลัก", collapse: "ย่อเมนู", expand: "ขยายเมนู", open: "เปิดเมนู", close: "ปิดเมนู", member: "สมาชิก" },
  en: { create: "Create QR code", navigation: "Main navigation", collapse: "Collapse sidebar", expand: "Expand sidebar", open: "Open menu", close: "Close menu", member: "Member" },
  "zh-CN": { create: "创建二维码", navigation: "主导航", collapse: "收起侧边栏", expand: "展开侧边栏", open: "打开菜单", close: "关闭菜单", member: "会员" },
};

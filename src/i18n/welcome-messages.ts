import { imageMessages } from "./image-messages";
import type { Locale } from './messages';
const th={...imageMessages.th,effect:'เอฟเฟกต์',none:'ไม่มี',fade:'Fade · ค่อย ๆ จาง',effectHelp:'จางเข้าและออกครั้งละ 0.3 วินาที รวมอยู่ในเวลาที่ตั้งไว้',content:'เนื้อหา',help:'ตั้งค่าหน้าจอก่อนเปิดเอกสาร PDF',welcome:'หน้าจอต้อนรับ',enable:'แสดงหน้าจอต้อนรับ',preview:'ดูตัวอย่างหน้าต้อนรับ',seconds:'เวลา (วินาที)',skip:'ข้าม',required:'เพิ่มรูปภาพเพื่อแสดงหน้าจอต้อนรับ',};
export const welcomeMessages:Record<Locale,{[K in keyof typeof th]:string}>={th,
 en:{...imageMessages.en,effect:'Effect',none:'None',fade:'Fade',effectHelp:'Fade in and out for 0.3 seconds each, included in the selected time.',content:'Content',help:'Set the screen shown before your PDF page',welcome:'Welcome screen',enable:'Show a welcome screen',preview:'Preview welcome screen',seconds:'Time (seconds)',skip:'Skip',required:'Add an image to show the welcome screen.',},
 'zh-CN':{...imageMessages['zh-CN'],effect:'效果',none:'无',fade:'淡入淡出',effectHelp:'淡入和淡出各 0.3 秒，包含在设置的时长内。',content:'内容',help:'设置打开 PDF 页面前显示的画面',welcome:'欢迎画面',enable:'显示欢迎画面',preview:'预览欢迎画面',seconds:'时间（秒）',skip:'跳过',required:'请添加欢迎画面图片。',}};

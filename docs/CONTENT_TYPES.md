# ประเภท QR และแถบเลื่อน

22 พฤศจิกายน 2026 · P1-11 / D-009

## ใช้งาน

D-010: ผู้ยังไม่เข้าสู่ระบบใช้ได้เฉพาะเว็บไซต์/ข้อความ อีก21ประเภทมี lock และเปิดกล่องเข้าสู่ระบบก่อนฟอร์ม รายละเอียด [ACCESS.md](ACCESS.md)

ปุ่มประเภทเล็กลงเป็น 100 × 70 CSS px (จอแคบ 92 px) ในแถบเลื่อนแนวนอน 23 ประเภท ใช้นิ้วปัด/trackpad/ปุ่มก่อนหน้า–ถัดไปหรือคีย์บอร์ด Arrow/Home/End แล้ว Enter เพื่อเลือก ไม่มี auto-play; คงข้อมูลแต่ละประเภทเมื่อสลับประเภทหรือภาษา และล้างเมื่อกดเริ่มต้นใหม่

| ประเภท | ข้อมูลที่ใส่และผลเมื่อสแกน |
| --- | --- |
| เว็บไซต์, ข้อความ | URL http/https หรือข้อความ Unicode ตามเดิม |
| PDF | รุ่นใหม่: อัปโหลดหรือURL → หน้าเอกสาร4template/6themeผ่านDynamic QR; [PDF.md](PDF.md) รุ่นเก่าคงURLเดิม |
| รูปภาพ, วิดีโอ, MP3 | ลิงก์ไฟล์หรือหน้าสื่อที่มีอยู่แล้ว เปิดลิงก์โดยตรง |
| vCard Plus, รายการลิงก์, สังคมออนไลน์, ธุรกิจ, คูปอง, แอป, แลนดิ้งเพจ, ผลิตภัณฑ์, เมนู, ผลตอบรับ, เพลย์ลิสต์ | ลิงก์หน้าที่มีอยู่แล้ว เช่น นามบัตรออนไลน์ หน้าเมนู แบบฟอร์ม feedback หรือรายการเพลง |
| vCard | ชื่อ/นามสกุล บริษัท โทรศัพท์ อีเมล เว็บไซต์ → vCard 3.0 อยู่ใน QR |
| Wi-Fi | SSID, WPA/WPA2 หรือ WEP หรือไม่มีรหัสผ่าน, hidden → Wi-Fi payload |
| WhatsApp | เบอร์รวมรหัสประเทศและข้อความ → wa.me draft |
| อีเมล | ผู้รับ หัวข้อ ข้อความ → mailto draft |
| SMS | เบอร์รวมรหัสประเทศและข้อความ → sms URI draft |
| บาร์โค้ด 2D | QR Code สำหรับข้อมูลที่ใส่เอง; ยังไม่ใช่ Data Matrix/PDF417 |

บันทึกขอบเขตเดิม22พ.ย. (PDFและDynamicเปลี่ยนตามD-020/D-023แล้ว): ถามผู้ใช้เรื่องอัปโหลด/สร้างหน้าปลายทางและความหมายบาร์โค้ด 2D แล้ว ยังไม่ได้รับคำตอบระหว่างงาน จึงทำ link-based media/pages และ QR Code format ก่อน โดยข้อความในฟอร์มระบุการใส่ลิงก์และรูปแบบชัดเจน ไม่มี upload/storage/public-page hosting/dynamic redirect เพิ่มในรอบนี้ ไม่อ้างว่าเป็น vCard Plus page builder หรือ file hosting แล้ว

## โค้ดและการตรวจข้อมูล

- domain/qr-payload.ts: ย้ายกฎ payload เดิมออกจาก lib/qr; lib คง re-export เพื่อไม่กระทบ callers และ UTF-8 byte-string adapter
- domain/qr-content.ts: catalog, structured serialization และ validation ไม่พึ่ง React/Next/vendor
- components/qr-type-picker.tsx: carousel, keyboard, reduced motion, edge controls
- components/qr-content-fields.tsx: ฟอร์มตามประเภท; i18n/content-messages.ts แปลไทย อังกฤษ จีน
- qr-studio เก็บค่าฟอร์มใน memory ไม่ส่ง Wi-Fi password/ข้อมูลส่วนตัวไป storage หรือ API
- จำกัดผลลัพธ์รวม 800 UTF-8 bytes ตาม renderer เดิม; URLs เฉพาะ http/https ไม่มี credentials; ไม่ fetch URL เพื่อ preview จึงไม่เปิด SSRF/remote file processing ในรอบนี้
- escape Wi-Fi delimiter/vCard property, ปฏิเสธ control characters ในช่องบรรทัดเดียวและ UTF-16 surrogate ไม่สมบูรณ์, percent-encode mail/message query; ฟอร์มร่างข้อความไม่กดส่งให้ผู้ใช้
- vCard ใช้ CRLF และพับบรรทัดไม่เกิน 75 UTF-8 octets; WPA 8–63 ตัวหรือ 64 hex; WEP 5/13 ASCII หรือ 10/26 hex; SSID สูงสุด 32 bytes

## หลักฐานและขอบเขต

Unit tests ตรวจ link categories/URL อันตราย, Wi-Fi escaping/open network, vCard injection/folding, mailto/SMS/WhatsApp Unicode/query และ byte budget. Browser tests ตรวจทั้ง 23 ตัวเลือก navigation/keyboard/form state/reset/สามภาษา/viewports 320–1920 และ PNG decode ของ PDF/image/Wi-Fi/vCard/email/WhatsApp/SMS/raw QR รวมไม่ fetch URLs ภายนอก

Chrome desktop/mobile emulation ไม่แทนการต่อ Wi-Fi/บันทึก contact/เปิดแอปส่งข้อความบนอุปกรณ์จริง การจัดการ URI ขึ้นกับแอปสแกนและระบบโทรศัพท์ ยังไม่มีผลอุปกรณ์จริง/Safari ไม่อ้าง ASVS compliance จากการทดสอบชุดนี้

อ้างอิง serialization: [ZXing Barcode Contents](https://github.com/zxing/zxing/wiki/Barcode-Contents), [vCard 3.0 RFC 2426](https://www.rfc-editor.org/rfc/rfc2426), [mailto RFC 6068](https://www.rfc-editor.org/rfc/rfc6068), [SMS RFC 5724](https://www.rfc-editor.org/rfc/rfc5724). vCard 3.0 ใช้เพื่อความเข้ากันได้กับ scanner ตาม ZXing แม้มี RFC 6350 รุ่นใหม่กว่า

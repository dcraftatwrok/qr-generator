# ประเภทสมาชิกและการกลับจากเข้าสู่ระบบ

22 พฤศจิกายน 2026 · P2-04 / D-010

## พฤติกรรม

- Guest ใช้เว็บไซต์และข้อความได้ครบทั้งปรับรูปแบบ/ดาวน์โหลด อีก21ประเภทมีไอคอนกุญแจแต่ยังมองเห็นและกดได้
- กดประเภทสมาชิกแล้วแสดง dialog กลางจอบน desktop / bottom sheet บนมือถือ มีชื่อประเภท, เข้าสู่ระบบ, ลงทะเบียน และปุ่มปิด (นำปุ่ม “ใช้เว็บไซต์หรือข้อความต่อ” ออกตามคำขอ 22 พ.ย.) ไม่เปิดฟอร์มสมาชิกก่อน login
- ปิดด้วย Escape/ปุ่มปิด/พื้นที่นอกกล่อง งานเดิมไม่เปลี่ยน; คืน focus ไปปุ่มเดิม มี Tab loop และ body scroll lock
- Login/register เก็บประเภทที่เลือกไว้ผ่าน `type` ที่ตรวจ allowlist พร้อมภาษา; หลัง email auth กลับ `/?type=...&lang=...&resume=1` และเปิดฟอร์มนั้น Google ส่ง callback URL แบบเดียวกันไป SDK แต่ยังต้องให้ผู้ใช้เลือกบัญชี/consent เพื่อยืนยัน callback จริง
- Link กลับไปสร้าง QR จาก auth คืน draft เดิมโดยไม่บังคับเปิดประเภทสมาชิก; สมัคร/เข้าแบบปกติที่ไม่มี type ยังกลับ /account เช่นเดิม

## การตรวจ session และข้อมูล

- Home อ่าน session ฝั่ง server แล้วส่งเฉพาะ boolean; direct link ประเภทสมาชิกเมื่อไม่มี session ยังเปิดได้เพียงกล่องเข้าสู่ระบบ
- `/api/qr/access` อ่าน session ฝั่ง server คืน `{allowed}` เท่านั้น: 200/401/503 และ private,no-store; ไม่เชื่อ signedIn จาก query/storage, ไม่คืน email/token ให้ browser
- Client ตรวจ endpoint ก่อนเปลี่ยนไปประเภทสมาชิกและก่อน export สมาชิก; เมื่อกลับ focus ตรวจใหม่ หาก session ใช้ไม่ได้กลับประเภทเว็บไซต์และแสดงกล่อง เมื่อไม่มี config/provider error ปิดสิทธิ์สมาชิกไว้
- การตรวจใช้ Neon SDK และ cache session cookie 60วินาทีตาม config ปัจจุบัน; ไม่อ้าง immediate revocation ของ remote sessions
- นี่เป็นการจำกัดการใช้งานในแอปที่ render QR ใน browser ไม่ใช่ DRM หรือการป้องกันผู้ใช้ดัดแปลงโค้ด JavaScript; persistence/upload/server operations ในอนาคตยังต้องตรวจ authorization ฝั่ง serverทุกครั้งแยกต่างหาก
- Return URL สร้างเองจาก enumประเภท+locale ไม่รับ `next`/URL ภายนอก จึงไม่เปิด arbitrary redirect
- Draft บันทึกเฉพาะเมื่อกดเข้าสู่ระบบ/ลงทะเบียนจากกล่อง ใน sessionStorage ของแท็บเดียว มี memory fallback ถ้า storage ใช้ไม่ได้: URL/text ของguest, สี/รูปแบบ/ขนาด/กรอบ/ข้อความตกแต่ง; ไม่เก็บ auth password/token หรือข้อมูลฟอร์มสมาชิกเช่น Wi-Fi password
- รับคืน draft ภายใน30นาที ลบเมื่ออ่านคืน/reset/ปิดแท็บ; ไม่ใช่บัญชีบันทึก QR ถาวร ไม่ใส่ payload ลง URL หรือส่ง backend. หาก storage ใช้ไม่ได้และต้อง reload/OAuth ข้ามหน้า memory fallback อาจรักษา draft ไม่ได้

## โค้ดและหลักฐาน

`domain/qr-access.ts` ดูแล allowlist/guest access; `infrastructure/studio-draft.ts` ดูแล temporary browser storage; `qr-login-gate.tsx` ดูแล dialog; QRStudio/QRTypePicker/AuthScreen และ server pages เชื่อม flow แยกจาก payload/renderer

`tests/access.spec.ts`: guest types21 locks, ทั้ง21ปุ่มเปิดกล่อง, focus/Escape/ปิดคืนงาน, deep link/redirect allowlist, member session expiry จำลองบล็อกดาวน์โหลด. `tests/content.spec.ts` mock เฉพาะ access endpoint เพื่อแยก rendering regressions ไม่ใช่หลักฐาน auth จริง. `tests/auth-live.spec.ts` opt-in สร้าง/ลบบัญชีจำลองและตรวจ register/login return กับ draft/design ด้วย sessionจริง ปิด trace/screenshot/video เพื่อไม่เก็บ credentials

ผลล่าสุด: Unit25/typecheck/production build ผ่าน; Playwright34ผ่าน2ข้าม (ไม่มีconfig) รวมlive email gate→signup/login→ประเภทเดิมพร้อมdraft/design ทั้งdesktop/mobileemulation บัญชีจำลองถูกลบแล้ว GooglecallbackURL+authorizationredirectตรวจผ่าน แต่consentcallbackยังไม่ตรวจ

ภาพหน้าจอ: [Desktop](screenshots/login-gate-desktop.png) · [Mobile emulation](screenshots/login-gate-mobile.png)

ยังไม่ได้ตรวจ Safari/มือถือจริงหรือ Google callback หลัง consent. ไม่อ้าง ASVS certification จากชุดทดสอบนี้


P2-05 / D-011: สมาชิกมี sidebar ร่วมกับ /account; guest ใช้ header เดิม หากตรวจ session แล้วหมดอายุจะกลับ layout guest พร้อม policy เดิม การยุบ/ขยายเมนูคงข้อมูล QR/สีที่กำลังแก้ไข; preference เป็น boolean localStorage แยกจาก draft และ auth ดู AUTH.md

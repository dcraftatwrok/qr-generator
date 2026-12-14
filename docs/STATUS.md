# สถานะล่าสุด QR Generator

อัปเดต: 14 ธันวาคม 2026 · Asia/Bangkok

## งานล่าสุดและ phase

- **GIT-01 IN_PROGRESS / D-044:** ดำเนินการสร้างใหม่ dcraftatwrok/qr-generator แบบprivateตามคำขอ Git bootstrapและbranchdev/uat/prodพร้อม กำลังcommit→merge→push; กลับdevหลังส่งต่อ ไม่deploy

- **QA-01 DONE review (14 ธ.ค.):** [รายงานมาตรฐานโค้ด](CODE_REVIEW_2026-12-14.md) สรุปยังไม่พร้อมproduction/P1เกณฑ์คุณภาพยังเปิด พบ4ข้อ: rejected-requestไฟล์เพิ่มไม่จำกัด, headersไม่ทั่วroutes, PDFexpiryไม่มีrecovery, languagefallbackทับexactmatch ยืนยัน3ข้อด้วยisolatedprobes; ไม่แก้appcode/cloud/data
- รอบนี้ unit/API/architecture **160 ผ่าน**, TypeScriptผ่าน; QR browser smoke **5ผ่าน/1ติดENOSPCตอนปิดChrome**; buildหยุดหลังพบdiskเหลือประมาณ766MiB จึงยังไม่มีผลbuildล่าสุด ไม่ใช่ผลสแกนเครื่องจริง Dependency audit **QA-06 BLOCKED** รออนุญาตส่งmetadataไปnpmregistryหลังauto-reviewปฏิเสธ

- **P1-23 DONE static smoke (4ธ.ค.):** ผู้ใช้เริ่มทดสอบเว็บไซต์ เลือก https://techsurf-th.web.app/ ตรวจactualGuestหน้า3000 HTTP200 ดาวน์โหลดPNG/SVGและdecodeตรงURLทั้งChrome desktop/mobileemulationรวม4ไฟล์ ไม่พบruntimeerror/แนวนอนล้น ถัดไปผู้ใช้ลองกรอก/ดีไซน์/สแกนจริง และทดสอบmember save/Dynamicแยก ผลนี้ไม่ครอบคลุมauth/DB/ปลายทางเว็บจริง

- **P2-24 DONE / D-043:** ผู้ใช้สั่งเริ่มทดสอบใหม่ ลบ4บัญชีในdev-authผ่านManaged Auth APIแล้ว ตรวจusers/sessions/accountsเหลือ0 QR1และโฟลเดอร์2เก็บเดิม สมัครใหม่จะได้userIDใหม่ ไม่ได้สิทธิ์QRเก่าอัตโนมัติ ไม่เปลี่ยนschema/config/branch main

- **P2-23 DONE local / D-042:** signup email → OTP → password และ recovery ใช้ shared form/use case/validation มี confirm/resend/error handling และ fresh upstream session checks หลัง revoke เชื่อม Neon signed webhook → EmailService → Gmail แล้ว ทดสอบบน temporary branch แยกผ่านครบแล้ว เปิดกับ local dev-auth/3000 พร้อม flags และ verification/revoke policy แล้ว
- Unit/API/architecture **160 ผ่าน**, TypeScript ผ่าน, production build ผ่าน; browser actual routes **12 ผ่าน / 2 skip** (unconfigured ไม่ตรง env) สามภาษา 320–1920px Chrome desktop/mobile emulation ตรวจภาพแล้ว live auth **4 ผ่าน** desktop/mobile emulation รวมสมัครใหม่ บัญชีเก่าไม่verified/recovery/QRคงเดิม/revoke/login/logout
- ผู้ใช้ส่งภาพยืนยันอีเมลเข้า Gmail Inbox จริงแล้ว; SMTP TLS/authentication และ accepted delivery จริงผ่าน; ทดสอบจริงเห็น email verified/password reset, userID/QR คงเดิม และ session เก่าถูกปฏิเสธแล้ว แก้ปัญหา providerส่งรหัสสองpurpose โดยไม่ส่ง email-verification ที่ฟอร์มนี้ไม่ใช้; SDK error mapping และชุดทดสอบแก้แล้วรอบสุดท้ายผ่าน
- ผู้ใช้อนุญาต **ngrok ชั่วคราวและการผ่าน email/OTP** เฉพาะ webhook หลัง auto-review ต้องการขอบเขตชัดเจน ปิด inspection ใช้ relay127.0.0.1:3001 เฉพาะPOST webhook เส้นทางอื่น404/ไม่มีลายเซ็น401 ไม่ใช่ public deployment ถาวร
- Google account linking P2-19 คง policyเดิม: login → บัญชีของฉัน → เชื่อมGoogle; ยังไม่ยืนยัน consent จริง ไม่ auto-link จากอีเมลตรงกัน
- Concept ทุกงาน: Reuse/Clean Architecture/OWASP และคงดีไซน์เดิม (D-015/D-016) P1-07/P1-08 ยังไม่ปิด

## งานต่อ

- งานจากรีวิว: QA-02 limiter → QA-03 headers/P1-07 → QA-04 PDFexpiry และ QA-05 language; เดินP1-08usecases/repositoryต่อ จัดพื้นที่ดิสก์ก่อนตรวจbuild/browserที่ค้าง รายละเอียด/เกณฑ์อยู่TASKSและรายงาน ไม่ลบไฟล์ผู้ใช้โดยอัตโนมัติ

0. ทดสอบเว็บไซต์ Techsurf ร่วมกับผู้ใช้: เริ่มStatic (ปิดใช้QRเดิมเมื่อเปลี่ยนเว็บไซต์ถ้าอยู่หน้าสมาชิก) → ดีไซน์ → ดาวน์โหลด/บันทึกตามสถานะบัญชี → สแกนมือถือจริง แล้วจึงทดสอบDynamic ไฟล์QAอยู่.local-data/qa-website-20261204 ไม่ล้างผู้ใช้ซ้ำ

1. ลอง http://127.0.0.1:3000/register หรือ /forgot-password กรอก email → OTP → ตั้ง password; เว็บหลักทั้งสองหน้า200 ปุ่มส่งพร้อมใช้ invalid email400 และ unsigned webhook401 ตรวจแล้ว ไม่สร้างบัญชีจริงเพิ่มในdev-authเพื่อsmoke
2. main server3000/relay3001/ngrokยังเปิดชั่วคราว ไม่มีOTPreader/observerในrelayที่เปิดให้ผู้ใช้; ผู้ใช้เริ่มสมัครใหม่และลอง OTP (ยืนยัน Inbox จากภาพแล้ว) และเชื่อม Google/consent จริง ก่อนปิด P2-01
3. ก่อนหยุด tunnel ปิด flow และ webhook subscription ให้สอดคล้องตาม [EMAIL](EMAIL.md); ถาวรต้องมี HTTPS endpoint ไม่อ้าง unattended service/automation
4. ตรวจ Safari/Firefox/Edge/iOS/Android จริง และ ASVS5.0.0 ราย requirement/production distributed quota/retention/secrets ยังไม่ตรวจครบ

## งานค้างเดิม

- P2-12 BLOCKED เฉพาะ subfolder cloud migration003; P2-14 BLOCKED เฉพาะ customslug migration004 ยังไม่apply ตามscopeเดิม
- P2-13 IN_PROGRESS diagnostic folder API503 ยังต้องไล่ต้นเหตุ
- P5-01 IN_PROGRESS เฉพาะ PDF; ก่อน production ต้อง storageถาวร/scan/cleanup/retention/backup/quota ตาม [PDF](PDF.md)
- งาน UI ล่าสุด P1-22 โลโก้บันทึกต่อท้าย preset ใน gridเดียว กากบาทแดง/confirmation; P1-20 website preview; P2-18 URL switchในข้อมูลพื้นฐาน; P2-17 โฟลเดอร์ในองค์ประกอบ คงอยู่ ไม่มี redesign ในงานauth

## คู่มือและ continuity

- [AUTH](AUTH.md) · [EMAIL](EMAIL.md) · [LOCAL_DEVELOPMENT](LOCAL_DEVELOPMENT.md) · [Component audit](COMPONENT_AUDIT.md)
- [PLAN](PLAN.md) owns scope/decisions · [TASKS](TASKS.md) owns IDs/status · [WORKLOG](WORKLOG.md) owns history
- Neon project orange-hill-17865623 / dev-auth br-broad-resonance-a1ln44c1 แผนFree Singapore0.25CU; test branch br-soft-mountain-a1nc5e5h ลบแล้ว พร้อมปิด3100และลบ.env.auth-test.local ไม่แก้schema/แผน
- Companion [แผนและความคืบหน้า](https://chatgpt.com/space/page_0696bcb67d54819188affaca25cab6cb), ID page_0696bcb67d54819188affaca25cab6cb; GIT-01สถานะรอownerซิงก์sequence80ด้วยpages:write-pageแล้ว ตรวจreceiptไม่มีrejected/ignored รักษาประวัติเดิม ไม่มีPagepreviewtool
- Companion [Tech stack](https://chatgpt.com/space/page_b93a36c7d3d881918281ce5f3ae2b4a7), ID page_b93a36c7d3d881918281ce5f3ae2b4a7; ไม่สร้างPageซ้ำ ไม่มีbackgroundwork/แจ้งเตือนหรือซิงก์อัตโนมัติ

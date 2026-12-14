# บอร์ดงาน QR Generator

อัปเดต: 14 ธันวาคม 2026 · Phase 1 ยังไม่ปิดเกณฑ์คุณภาพ; มีงาน Phase 2/3/PDF บางส่วนแล้ว

สถานะ: TODO = ยังไม่เริ่ม, IN_PROGRESS = กำลังทำ, BLOCKED = มีสิ่งที่ต้องรอระบุชัดเจน, DONE = มีผลลัพธ์ผ่านเกณฑ์, DEFERRED = เก็บไว้พิจารณาภายหลัง

งานเขียนเอกสารและพัฒนาเป็นงานของผู้ช่วยเมื่อได้รับมอบหมาย การยืนยันเป้าหมายธุรกิจและขอบเขตเป็นการตัดสินใจร่วมกับผู้ใช้ ลำดับงานไม่ใช่กำหนดส่งรายวัน

## Review และ quality follow-up

| ID | งาน | สถานะ | เกณฑ์ตรวจรับและหลักฐาน/สิ่งที่รอ |
| --- | --- | --- | --- |
| GIT-01 | นำ snapshot ขึ้น GitHub และตั้ง dev → uat → prod | IN_PROGRESS | ผู้ใช้ทักว่ายังไม่มีrepo จึงดำเนินการสร้างใหม่ตามคำสั่งเดิม ใช้บัญชีCLI dcraftatwrok/private qr-generator; bootstrapและbranchพร้อม เตรียมappcommit/merge/push/ตรวจremote |
| QA-01 | รีวิวมาตรฐานโค้ดทั้ง workspace ตามคำขอ 14 ธันวาคม 2026 | DONE | [รายงาน](CODE_REVIEW_2026-12-14.md) มี 4 findings พร้อมตำแหน่ง/แนวแก้; unit/API/architecture160และTypeScriptผ่าน; probesยืนยัน3ข้อ; browser5ผ่าน1ติดENOSPC/buildหยุด/ไม่ได้liveDB; ไม่แก้โค้ดแอป auditแยกQA-06 |
| QA-02 | แก้ limiter สร้างไฟล์หลังปฏิเสธคำขอ (R-01/P1) | TODO | rejected requests ต้องไม่เพิ่ม recipient state ไม่จำกัด; global/recipient quota atomic พร้อม negative/concurrent tests |
| QA-03 | Security headers ครอบคลุม routes (R-02/P2) | TODO | ร่วมP1-07: CSP/frame-ancestors/nosniffตามบริบท; ตรวจresponseจริง/production/OAuth/export ไม่อ้างASVSทั้งระดับ |
| QA-04 | PDF หมดอายุมีทางกลับผ่าน entry guards (R-03/P2) | TODO | หลัง5นาทีมีexpiry/recoveryflowและรักษาdoc; ไม่ข้ามpassword/version/schedule/scanpolicy |
| QA-05 | เลือก language exact match ก่อน fallback (R-04/P2) | TODO | en-US/enและzh-CN/zhไม่ขึ้นกับลำดับrules; คงAccept-Language priority/country precedence |
| QA-06 | ตรวจ dependency advisory ล่าสุดกับ npm registry | BLOCKED | auto-reviewปฏิเสธการส่งชื่อ/เวอร์ชันdependenciesไปregistry.npmjs.org; ขออนุญาตผู้ใช้แล้ว14ธ.ค. ยังไม่มีคำตอบหรือผลaudit ไม่ติดตั้ง/แก้แพ็กเกจ |

## Phase 0

| ID | งาน | สถานะ | เกณฑ์ตรวจรับและหลักฐาน/สิ่งที่รอ |
| --- | --- | --- | --- |
| P0-01 | วิเคราะห์ฟีเจอร์และร่าง roadmap | DONE | PLAN.md มี Static/Dynamic ขอบเขตแต่ละ Phase และประเด็นเปิด |
| P0-02 | ตั้งเอกสารและระบบส่งต่องาน | DONE | README, AGENTS, PLAN, TASKS, STATUS และ WORKLOG เชื่อมโยงครบ; กำหนดขั้นตอนอัปเดต |
| P0-03 | ร่างหน้าจอและเส้นทางสร้าง QR | IN_PROGRESS | header นำไปหน้า /login และ /register ตาม D-008 แล้ว; backend จริงเปิดแล้วตาม P2-03; มีหน้า URL/text ใช้งานจริงและภาพ desktop/mobile ใน docs/screenshots; เพิ่ม Wi-Fi/vCard ใน P1-11 แล้ว เหลือทบทวนครบ Phase |
| P0-04 | แตกข้อกำหนด Phase 1 | IN_PROGRESS | URL/text และ validation บันทึกใน LOCAL_DEVELOPMENT.md พร้อม tests; เพิ่ม Wi-Fi/vCard แล้ว เหลือโลโก้และตรวจรับครบ Phase |
| P0-05 | เปรียบเทียบทางเลือกสถาปัตยกรรม | IN_PROGRESS | PLAN.md มีข้อเสนอ Next.js/Neon และเทียบ Vite แบบ static พร้อมผลต่อต้นทุน; เหลือปรับตาม MVP และตรวจเงื่อนไขก่อนสรุป |
| P0-06 | ยืนยันกลุ่มเป้าหมายและขอบเขต MVP | BLOCKED | รอคำตอบ Q-001/Q-002; บันทึกเป็นข้อสรุปใน PLAN เมื่อมีคำตอบ |
| P0-07 | สรุปแผนพัฒนาและประมาณงาน | TODO | หลัง P0-03 ถึง P0-06 มีขอบเขตตรวจรับ ลำดับ dependency และประมาณการพร้อมสมมติฐาน |
| P0-08 | เอกสารและ diagram Tech stack | DONE | TECH_STACK.md, SVG/PNG รุ่น 02 พร้อมโลโก้ทางการ 13 ตัวและแหล่งที่มา; Page เอกสารอัปเดตภาพแล้ว; ตรวจ PNG แล้ว; FigJam แยกเป็นทางเลือกที่รอเลือกทีม |

## Phase 1 ถึง Phase 5

### หลักการคุณภาพที่เพิ่มวันที่ 19 พฤศจิกายน 2026

| ID | งาน | สถานะ | เกณฑ์ตรวจรับและหลักฐาน |
| --- | --- | --- | --- |
| P0-09 | บันทึกแนวคิด Reuse / ทุกอุปกรณ์ / OWASP / Clean Architecture | DONE | 23 พ.ย. ยืนยันD-015เพิ่มReuseร่วมกับarchitecture/securityทุกงาน บันทึกAGENTS/PLAN; บันทึก D-005, matrix อุปกรณ์, ASVS baseline และกฎ dependency ใน PLAN/AGENTS; เพิ่ม P1-06 ถึง P1-08; ซิงก์ companion Page และอ่านกลับยืนยันพร้อมรักษาเนื้อหาเดิม |
| P1-06 | ตรวจและปรับ UI ให้ครอบคลุมอุปกรณ์ | IN_PROGRESS | รอบ P1-09 ตรวจ Chrome desktop/mobile emulation และ overflow 320/390/768/1024/1440/1920 px สามภาษาผ่าน; เหลือ matrix browser/อุปกรณ์จริง, keyboard/accessibility/zoom ตาม PLAN |
| P1-07 | ทบทวนความปลอดภัย Phase 1 ตาม OWASP | TODO | threat model และ checklist ASVS 5.0.0 L1 ที่เกี่ยวข้อง มี requirement ID, ผล PASS/FAIL/NOT_TESTED/N/A พร้อมเหตุผลและหลักฐาน; ทดสอบ input/XSS, headers/CSP, data privacy, dependency และข้อกำหนด upload เมื่อเพิ่มโลโก้ |
| P1-08 | แยกขอบเขตโค้ดตาม Clean Architecture | IN_PROGRESS | P1-10 แยก design domain, renderer contract และ browser adapter แล้ว; P1-11 ย้าย payload rules เข้า domain แล้ว D-035แยกUTF-8adapterและเพิ่มimportboundaryguardแล้ว ยังต้องทบทวนusecases/serverarchitectureทั้งระบบ; แยก domain/application จาก React/Next/DOM/QR library, adapter สำหรับ render/export, ตรวจ import boundaries และ tests พฤติกรรมเดิมรวม Unicode/export ผ่าน |
| P1-09 | ฟอนต์และ UI ไทย/อังกฤษ/จีน | DONE | Noto self-hosted, typed dictionaries th/en/zh-CN, สลับภาษาโดยคง QR/design และแปล error/status/lang; Vitest 15 และ Playwright 8 ผ่าน รวม mixed-language PNG/ฟอนต์ local/overflow 320–1920 px; typecheck/build ผ่าน ภาพ studio-*-desktop/mobile.png |
| P1-10 | กรอบธุรกิจและข้อความใต้ QR | DONE | สีกรอบ Boutique 6 สี+custom แยกจาก QR; typecheck/การทดสอบสี PNG/SVG และ locale/reset ผ่าน; ผู้ใช้แก้ความเข้าใจ: ต้องการกรอบรูปวัตถุตามภาพ เพิ่ม 7 แบบและแถวตัวอย่างเลื่อนแนวนอน; D-007: ไม่มีกรอบ/Minimal/Signature/Boutique, ชื่อธุรกิจ/CTA, preview/PNG/SVG; Vitest 15, Playwright 14, typecheck/build ผ่าน 22 พ.ย.; ถอดรหัส PNG/SVG ทั้ง 3 กรอบ เทียบ pixels ตรงกัน ทดสอบ dense Unicode 512 px/markup/keyboard/reset/สามภาษา/overflow; ภาพ business-*.png และ frame-*.png; ยังไม่แทนมือถือจริง |
| P1-11 | ตัวเลือกประเภท QR แบบเลื่อนและฟอร์มเพิ่มเติม | DONE | แถบเลื่อน 23 ประเภท ปุ่ม100×70, keyboard/touch/arrows; structured Wi-Fi/vCard/WhatsApp/email/SMS, ไฟล์/หน้าแบบ URL และ 2D แบบ QR Code ตามสมมติฐาน D-009; Vitest23, browser cases24 ผ่านรวมแก้ selector ภาษาแล้ว, typecheck/build; docs/CONTENT_TYPES.md และ screenshots/content-types-*; upload/hosting/รูปแบบ 2D อื่นรอขอบเขตต่อ |

P0-09 เป็นงานเอกสารเท่านั้น งาน P1-06/P1-07/P1-08 ต้องผ่านก่อนจบ Phase 1; ทำ P1-08 และกำหนด security checklist ก่อนขยาย Wi-Fi/vCard แล้วตรวจซ้ำเมื่อเพิ่มโลโก้

ผู้ใช้อนุญาต local environment และ coding เบื้องต้นตาม D-004 แล้ว Phase 2–5 ยังเป็น backlog

| ID | งาน | สถานะ | ขึ้นกับ / เกณฑ์ตรวจรับ |
| --- | --- | --- | --- |
| P1-01 | ตั้งโปรเจกต์และหน้าใช้งานพื้นฐาน | DONE | Next.js/TypeScript/Tailwind, Node 22.23.2, lockfile, README และ LOCAL_DEVELOPMENT; dev/E2E/typecheck/build ผ่าน |
| P1-02 | QR สำหรับ URL และข้อความ | DONE | สร้างและถอดรหัสไฟล์ PNG จริงได้ URL/ภาษาไทย/emoji ตรงต้นฉบับ; Vitest 13 tests และ Playwright 4 tests ผ่าน; มือถือจริงอยู่ใน P1-05 |
| P1-03 | QR สำหรับ Wi-Fi และ vCard | TODO | P1-01; escape ข้อมูลถูกต้องและทดสอบกับแอปสแกนจริง |
| P1-04 | ปรับสี โลโก้ และตัวอย่าง | IN_PROGRESS | เลือกสี QR เอง+4 สีสำเร็จรูป ใช้กับ preview/PNG/SVG แล้ว; typecheck และ QR browser tests 6 tests ผ่าน 22 พ.ย.; จุดเหลี่ยม/มนและกรอบธุรกิจ P1-10 ใช้งานแล้ว; P1-15เพิ่มuploadโลโก้แล้ว28พ.ย.; เหลือตรวจรับเครื่องจริง/เกณฑ์Phase1ครบ |
| P1-14 | ตรึงแผงตัวอย่างเมื่อเลื่อนฟอร์ม | DONE | D-017: sticky16px สูง100dvh-32px/overflowautoเฉพาะสองคอลัมน์; single-columnคืนstatic/overflowvisible; Playwrightpreview-scroll+qr10casesผ่าน guest/member desktop/mobileemulation รวมfocusปุ่มท้ายแผงและขึ้นลง; 3ภาษาสูง500/900pxผ่าน TypeScript/buildผ่าน ภาพpreview-sticky-desktop/short.png |
| P1-13 | Select component กลางทั้งเว็บ | DONE | ล่าสุด23พ.ย.ปรับลูกศร10→8px/padding34pxที่ตัวแปรกลาง ตรวจCSSจริง390/1440pxผ่าน; D-014/D-016: ทั้ง6จุดใช้ui/select.tsx + select.cssโหลดจากroot คงดีไซน์เดิม; ตรวจ/my-qrจริงเปิดตรง/navigation/reload กรอบ1px/radius8px/พื้นขาว/padding8-40-8-12pxและ320/390/768/1440px/เลือกค่า/forced-colorsผ่าน บัญชีทดสอบลบแล้ว; TypeScript/buildผ่าน ภาพselect-library-restored-390/1440.png; ผลก่อนหน้าPlaywright18casesภาษา/sidebar/QR/contentผ่าน ไม่รันทั้งชุดซ้ำในรอบโหลดCSS |
| P1-12 | ตัวอย่าง QR อยู่บนสุดในจอคอลัมน์เดียว | DONE | Previewก่อนฟอร์มทั้งDOM/mobile/หน้าแคบ; desktopสองคอลัมน์; typecheck/buildและQR/sidebar/languages14casesผ่าน; ตรวจlayout60ชุดguest/member×3ภาษา×320–1920px ไม่ล้น; screenshots/preview-top-*-mobile.png |
| P1-05 | ดาวน์โหลดและตรวจรับ Phase 1 | IN_PROGRESS | PNG/SVG download ผ่าน browser tests; PNG decoder ผ่าน; เหลือครบ 4 ประเภท/โลโก้/ถอดรหัส SVG/มือถือจริง/Safari และติดตาม dev dependency advisory |
| P2-07 | Property หน้าสมาชิกตามภาพอ้างอิง | DONE | D-020ผู้ใช้ยืนยันUI+Dynamicในเครื่อง: 4หมวดครบ บันทึกจริงพร้อมfolder/validation; runtimeวันที่/เวลารายสัปดาห์/ภาษา/ประเทศเลือกเอง/รหัสผ่าน/scan cap atomic/เปลี่ยนปลายทางและสำเนา ใช้dev-authเดิม; migrationทดสอบbranchแยกแล้วลบ; Unit35/build/typecheckผ่าน E2E50ผ่าน2skip รวมlive desktop/mobileและcleanup; 18expanded layoutsผ่าน ไม่ใช่publicdomain/geoIP/analytics/Safari/เครื่องจริง; docs/QR_PROPERTIES.md |
| P2-06 | Flow สมาชิกและตัวอย่างเนื้อหาในมือถือ | DONE | เลือกประเภทแล้วเข้าเนื้อหาทันที ซ่อนย้อนกลับ/ถัดไปเฉพาะขั้นประเภท; TypeScript/member-flow+content+access14casesผ่าน; ล่าสุด23พ.ย.กรอบแนวiPhoneคงscreen9:19.5/แถบสถานะและแถบล่างประจำที่ เปลี่ยนหัวข้อเลือกประเภท QR Code; typecheck/member-flow4casesและตรวจ6ขนาดจอ+ข้อความยาวผ่าน; D-019: รุ่นทดลอง3ขั้นประเภท/เนื้อหา+phone preview/ดีไซน์+บันทึก ใช้23ประเภทและdomain/render/saveร่วม Guestเดิม; TypeScript/build/Unit31ผ่าน browser48กรณีที่ไม่skipผ่านหลังแก้fixtureและrerunเฉพาะsticky4/library2 (รอบเต็ม46ผ่าน2skip2fail); liveauth/save/edit/owner/cleanupผ่าน desktop/mobileemulation สามภาษา320–1920pxไม่ล้น ไม่มีhosting/Dynamic/billing; docs/MEMBER_STUDIO.md และscreenshots/member-flow-* |
| P2-01 | บัญชีผู้ใช้และสิทธิ์ | IN_PROGRESS | ปรับรหัสผ่านสมัครใหม่ 8–128 เสร็จ 22 พ.ย. live signup/login 8 และ 128 ตัวผ่าน, 7/129 ถูกปฏิเสธ; หน้า login/register/account เชื่อม Managed Auth จริง; live email signup/login/logout/reload/session guard และ Google redirect ผ่าน desktop/mobile emulation; เหลือ Google callback ด้วยบัญชีผู้ใช้และตรวจความปลอดภัย/การเข้าถึงข้ามบัญชีเมื่อมีข้อมูลส่วนตัว ก่อนปิดทั้ง Phase 2 |
| P2-04 | จำกัดประเภทสมาชิกและกลับมาทำงานหลัง login | DONE | นำปุ่มใช้เว็บไซต์/ข้อความต่อออกแล้ว typecheck/guest UI2casesผ่าน; Guest URL/text อีก21ประเภทlock/dialog/bottom sheet; session endpoint/เลือก/export checks, live email login/registerกลับประเภทพร้อมdraft/designผ่านทั้งdesktop/mobileemulation; Googleส่งcallbackตามtypeและถึงchooser (consentตรวจในP2-01); Unit25/browser34ผ่าน2skip/typecheck/build, docs/ACCESS.md/screenshots/login-gate-* |
| P2-05 | Layout สมาชิกพร้อม sidebar ยุบ/ขยาย | DONE | Sidebar หน้าสร้างQR/บัญชี 240→80px จำ preference; mobile drawer/keyboard/focus/resize/logout; state QR คงเดิม; 320–1920px/สามภาษาไม่ล้น; Unit25/browser38ผ่าน2skip/typecheck/build รวมlive auth/navigationทั้งdesktop/mobileemulation; docs/AUTH.md และ screenshots/sidebar-* |
| P2-03 | เปิดบริการ Neon Auth สำหรับบัญชีจริง | DONE | หลังผู้ใช้ยืนยัน สร้าง qr-generator (orange-hill-17865623), dev-auth branch, Auth/email-password/Google shared provider บน Free Singapore 0.25 CU; เก็บ env ที่ ignore ฝั่ง server เพิ่ม trusted origin 127.0.0.1:3000; live tests 4 ผ่าน รวม email/session/negative cases และ Google authorization redirect; callback ผู้ใช้ติดตาม P2-01 |
| P2-02 | บันทึกและจัดการรายการ QR | DONE | 23 พ.ย. ขยายลูกศร select เป็นส่วนกลางทั้งเว็บ ค่าล่าสุดห่างขอบ8px/พื้นที่ข้อความ34pxตามP1-13; Playwrightภาษา/sidebar8casesและbuildผ่าน CSS fixtureทุกชนิด+ช่องใหม่320/390/768/1440px/select/forced-colorsผ่าน ภาพshared-select-spacing-mobile.png; บันทึกจริงรายบัญชีบนdev-auth พร้อมค้นหา/แบ่งหน้า/กรองและ10actionsตามภาพ; Unit31/typecheck/build/browser40ผ่าน2skip รวม2บัญชีcross-ownerทุกaction/CSRF/staleversion/PNGdecode/printทั้งdesktop/mobileemulation; docs/QR_LIBRARY.md และscreenshots/my-qr-*; ยังStaticไม่ใช่Dynamic |
| P3-01 | โดเมนและบริการส่งต่อ | IN_PROGRESS | D-020ผู้ใช้อนุมัติDynamicในเครื่อง; ข้อสรุป Q-004 และ Phase 2; เปิดได้โดยไม่ล็อกอินและจัดการรหัสไม่พบ |
| P3-02 | เปลี่ยนปลายทางและหยุด QR | IN_PROGRESS | D-020localเปลี่ยนปลายทางใช้QRเดิม/ปิดตามวันเวลาและcapผ่านlive testsแล้ว; เหลือworkflowpause/resumeเฉพาะและpublicdeploymentตามขอบเขตที่ต้องกำหนด |
| P4-01 | บันทึกเหตุการณ์เปิดลิงก์ | TODO | Phase 3 และ Q-005; นับตามนิยามและไม่ขัดขวาง redirect |
| P4-02 | กราฟรายวันและสรุปยอด | TODO | P4-01; ข้อมูลตัวอย่างเทียบยอดจริงได้และเขตเวลาถูกต้อง |
| P5-01 | PDF รูปภาพ และหน้าเนื้อหา | IN_PROGRESS | ผู้ใช้24พ.ย.ให้เริ่มPDFพร้อมออกแบบtemplate เริ่มPDFในเครื่อง ภาพ/ชนิดอื่นและcloudยังไม่เปิด |
| P5-02 | ทีม แพ็กเกจ และการชำระเงิน | DEFERRED | รูปแบบธุรกิจและสิทธิ์ใช้งานชัดเจนก่อน |

## วิธีใช้ในแต่ละวัน

1. เลือก 1–3 งานที่พร้อมจาก Phase ปัจจุบันและบันทึกใน STATUS ก่อนเริ่ม
2. เปลี่ยนเป็น IN_PROGRESS เมื่อเริ่มทำจริง ไม่เปลี่ยนสถานะเพราะถึงวันที่วางไว้
3. ระบุผลลัพธ์/หลักฐานเมื่อ DONE ถ้ารอข้อมูลให้ระบุสิ่งที่รอและย้ายไปงานอิสระ
4. เมื่อจบวัน อัปเดต STATUS และเพิ่ม WORKLOG พร้อมงานถัดไปที่เริ่มได้ทันที


## แก้ไข 24 พฤศจิกายน 2026

| ID | งาน | สถานะ | เกณฑ์ตรวจรับและหลักฐาน |
| --- | --- | --- | --- |
| P2-08 | สร้าง QR ใหม่เริ่มหน้าเลือกประเภท | DONE | เพิ่มเติม24พ.ย.เริ่มใหม่/Resetไม่มีประเภทactive รวมเว็บไซต์; ต้องเลือกก่อนเข้าเนื้อหา ย้อนกลับคงประเภทที่เลือก; ตรวจสามภาษา/keyboardผ่าน;  NewQRLink กลางสำหรับเมนู desktop/mobile และปุ่มบัญชี/library; ตรวจ route / จริงเปิดตรงและกดเมนูจากขั้น 2/3 ซ้ำเริ่มขั้น 1 ชื่อ/ข้อความ/สีไม่ติดเดิม คงภาษาไทยและดีไซน์; TypeScript + Playwright member-flow/content/access/sidebar/qr 26 ผ่าน; ภาพ create-new-desktop/mobile.png; mock access ไม่แทน live auth หรือ navigation จากบัญชี/library ซึ่งยังไม่ได้ตรวจซ้ำ |
| P2-09 | ย้ายปุ่มประเภท QR มาไว้ก่อนย้อนกลับ | DONE | MemberStudioFlow toolbar ใช้ library-secondary เดิม กลับขั้น1จาก2/3แล้วข้อมูล/สีอยู่ ไม่มีลิงก์ซ้ำในเนื้อหา; TypeScript/member-flow6ผ่าน desktop/mobileemulation รวมkeyboard/สามภาษา/320–1920px; ตรวจภาพ member-flow-content-* แล้ว ไม่แทนเครื่องจริง |
| P2-10 | ตัวเลือกวันที่ประกาศในตารางเวลา | DONE | QRValiditySettingsร่วมเดิม เปิด/ปิดวันเวลาและเลือกเขตเวลาได้อิสระจากweekly ไม่บังคับวันสิ้นสุด syncสถิติ; Unit36/TypeScript/member-flow8ผ่าน รวมactiveAtก่อน/ถึงเวลา/weekly+timezone/invalid dates, mocksave config, 3ภาษา×6ขนาด; ภาพpublication-date-* ไม่ใช่liveDB/publicroute/Safari/เครื่องจริง |
| P2-11 | ช่องชื่อ QR อยู่ในการ์ด | DONE | SettingsCard/SettingsSectionใช้qr-settings-cardร่วม คงinput/label/validation; TypeScript/member-flow8ผ่าน รวม3ภาษา/320–1920px/ชื่อคงเมื่อเปลี่ยนขั้น/บันทึกmock; ตรวจภาพmember-flow-content-desktopและpublication-date-mobileแล้ว ไม่ใช่Safari/เครื่องจริง |
| P2-12 | สร้างโฟลเดอร์จากฟอร์ม QR และโฟลเดอร์ย่อย | BLOCKED | Local implementationพร้อม: dialog/pickerร่วมstudio/library + parent validation + migration003; Unit/API43/TypeScript/build/Playwright14ผ่าน และlocalPostgres14.17ตรวจpreservation/สองowner/depth/concurrent50ผ่าน; รออนุญาตNeonชัดเจนหลังauto-reviewปฏิเสธ2ครั้ง เพื่อtestbranch→dev-auth→liveauth/library direct+navigation→cleanup; ยังไม่ใช้003บนcloud rootเดิมทำงานได้ subfolderปิดตามschema; docs/QR_LIBRARY.md |
| P2-13 | ตรวจและแก้โหลดโฟลเดอร์ไม่สำเร็จ | IN_PROGRESS | ผู้ใช้พบ503จริงหลังP2-12; ตรวจdriver/connection/API diagnosticแบบไม่เผยsecret แยกจากmigration003 ยังไม่สรุปต้นเหตุหรืออ้างแก้แล้ว |
| P2-14 | การกำหนด URL อัตโนมัติ/ชื่อท้ายลิงก์ตามภาพ | BLOCKED | Localพร้อม: URI auto/manual, domain validation/server/unique/immutable/copy; Unit/API54/typecheck/buildผ่าน URL Playwright4 + member-flow8ผ่าน desktop/mobileemulation สามภาษา320–1920px/เปิดตรง/เมนูสร้างใหม่ ตรวจภาพแล้ว PostgreSQLชั่วคราวmigration004/ข้อมูลเดิม/ชื่อซ้ำ/rollback/concurrency/tombstoneผ่านและล้างแล้ว; BLOCKEDเฉพาะmigrationบนNeonและlivechecksตามcloudgateเดิม schemaเก่าคงautoและซ่อนmanualตามP2-15 ไม่ใช่DONEจากmock |
| P2-15 | ลดความสับสนของส่วนลิงก์ QR | DONE | เปลี่ยนDynamicเป็นใช้ QR เดิมเมื่อเปลี่ยนเว็บไซต์ ซ่อนตัวเลือกcustomเมื่อยังใช้ไม่ได้ ตัดauto switch/URIplaceholder ใช้สถานะบอกถัดไป→บันทึกและแสดงURLจริงหลังsave; TypeScript + URL/member-flow12ผ่าน actual / เปิดตรง/เมนูสร้างใหม่ desktop/mobileemulation 3ภาษา320–1920px keyboard/autoและcustom mocksave ตรวจภาพurl-settings-simple-*แล้ว ไม่เปลี่ยนdomain/server/schema ไม่ใช่liveauth/Safari/เครื่องจริง |

| P5-03 | PDF พร้อมเทมเพลตหน้าเปิดเอกสาร | DONE | D-023 local: 4template/6theme/upload10MiBหรือURL/sharedpreview-publicpage/Dynamic save/owner+grant+scan-date-password; Unit/API66 TypeScript/buildผ่าน BrowserPDF6+member8+content4+access6ผ่านชุดย่อย Chrome desktop/mobileemulation3ภาษา320–1920px ตรวจภาพแล้ว; ไม่มีliveauth→DB→fileจริง/editrouteจริง/cloudหรือเครื่องจริง รายละเอียดPDF.md |
| P5-04 | PDF คู่สี ฟอนต์ และสีแถบนำทางกำหนดเอง | DONE | D-024: คู่สีเอง/heading-body font+color/nav color/reset ใช้resolver-preview-publicร่วมกัน configoptional+canonical/allowlist; Unit68 TypeScript/build PDFbrowser8และcustom2ซ้ำผ่าน Chrome desktop/mobileemulation3ภาษา320–1920px ตรวจภาพแล้ว ไม่ใช่liveDB/editrouteจริง/Safari/เครื่องจริง |
| P5-05 | หน้าจอต้อนรับ PDF | DONE | D-025: optional uploadPNG/JPEG/WebP5MiB16MP/เวลา2.5–10/preview-skip-replay/renderร่วมpublic รูปreencodeและowner/grant guard; Unit78 TypeScript/build PDF+welcome10และwelcome2ซ้ำผ่านChrome desktop/mobileemulationสามภาษา320–1920px ภาพwelcome-* auditprod0 ไม่ใช่liveDB/editrouteจริง/Safari/เครื่องจริง |
| P5-06 | รูปหน้าปก PDF กำหนดเอง | DONE | D-026: upload/replace/remove cover optional ทุกtemplate/preview/public contain ใช้imagepipeline/owner/grantร่วมwelcome Unit81 TypeScript/build browsercover2+PDF8+welcome2ผ่าน3ภาษา320–1920px Chrome desktop/mobileemulation ภาพminimalตรวจแล้ว ไม่มีliveDB/editrouteจริง/publicครบวงจร/Safari/เครื่องจริง |

| P5-07 | เพิ่มฟอนต์ไทย PDF และข้อความตัวอย่าง | DONE | D-027: Sarabun/Prompt/Kanit/Anuphan self-hosted +ตัวอย่างไทยอังกฤษ heading/body ผ่านUnit85 TypeScript/build PDFbrowser10 desktop/mobileemulation3ภาษา320–1920px ตรวจfontfilesโหลดเมื่อใช้และไม่มีremote ตรวจภาพแล้ว; ยังไม่ตรวจliveDB/editrouteจริง/publicend-toend/Safari/เครื่องจริง |

| P5-08 | เอฟเฟกต์ Fade หน้าจอต้อนรับ PDF | DONE | D-028: ไม่มี/Fade300msรวมเวลาเดิม skip/reducedmotion/replay/inert ร่วมpreview/public เก่าคงnone Unit87 TypeScript/build PDF8+welcome4ผ่านChrome desktop/mobileemulation3ภาษา320–1920px ภาพตรวจแล้ว; liveDB/editrouteจริง/publicend-toend/Safari/เครื่องจริงยังไม่ตรวจ |

| P5-09 | วิเคราะห์และออกแบบ PDF หลายไฟล์/หลายหน้าแนะนำ | DONE | D-029: PDF_MULTI_DESIGN.md+ตัวอย่าง2โหมด ตรวจinteraction/localChrome320/760px ไม่มีJSerrorและภาพแล้ว; DONEเฉพาะdesign แอปยัง1ไฟล์ ยังไม่ยืนยันimplementation/limits |

| P5-10 | PDF หลายไฟล์ หน้ารวมและนำเสนอรายเอกสาร | DONE | D-030 local: bulk/retry/reorder/replace/hide/undo/sharedtheme/legacy/publicguard/navigation; Unit93 TypeScript/build Browser16ผ่าน desktop/mobile emulation3ภาษา320–1920px POST/PATCHmockถอดรหัสQRเดิม รูปตรวจแล้ว; liveDB/publicbrowserครบวงจร/dragจริง/เครื่องจริงNOT_TESTED ตามPDF.md |

| P1-15 | โลโก้กลาง QR และตัวเลือกลาย QR | DONE | D-031 local: preset12/uploadPNG JPEG2MiB +19styles sharedrender/config/serverreencode; Unit97 TypeScript/buildผ่าน Browserหลัก+ตรวจซ้ำครอบคลุม78กรณี ชุดสุดท้าย12ผ่าน รวมPNG/SVGdecodeทุกลาย512/Unicodeหนาแน่น/กรอบ/512–2048px/save-edit-list/สามภาษา320–1920px Chrome desktop/mobileemulation ภาพactualrouteตรวจแล้ว; liveauth/DB/Safari/เครื่องจริงNOT_TESTED ไม่ปิดP1-07/08 |
| P2-16 | บันทึกจากขั้นดีไซน์แล้วกลับรายการ | DONE | D-031 local: saveขั้นดีไซน์→my-qr/เน้นรายการ/ดาวน์โหลดและแก้ไขจากlist ล้มเหลว/sessionหมดอายุคงform Guestexportเดิม โฟลเดอร์library/องค์ประกอบDynamic; browsermember/library/content/PDFregressionผ่าน actual / +mockAPI/routingLibrarycomponent ไม่ใช่liveauthDB ใช้rendererกลาง คงคำอธิบายWi-FiและStaticedit |

| P1-16 | คลังโลโก้ของฉันและรายละเอียดภาพ | DONE | D-032 local: บันทึกชื่อ/เลือกซ้ำ/ลบตามบัญชี คงQRsnapshot เงื่อนไขภาพ3ภาษาครบ; Unit/API103 TypeScript/build Browser12+ตรวจซ้ำ4ผ่าน ownership/CSRF/quota/persistenceไฟล์จริง; actualroute+mockauth3ภาษา320–1920px ภาพตรวจแล้ว; liveauthDB/เครื่องจริง/storageproduction NOT_TESTED |

| P1-17 | ขยายโลโก้กลาง QR | DONE | D-033 local: renderer ร่วมสเกลประมาณ 1.4 เท่า; TypeScript/Playwright 4 เคสผ่าน รวม PNG/SVG ทุกลาย/dense Unicode/กรอบ 512–2048px; กล้องมือถือจริง NOT_TESTED |

| P2-17 | คืนโฟลเดอร์ในองค์ประกอบ | DONE | D-034 local: FolderPicker/CreateFolderDialogร่วมlibrary เลือก/สร้างก่อนบันทึก Static/Dynamic คงfolderเดิม TypeScript/UnitAPI103ผ่าน Browser10ผ่าน Chrome desktop/mobileemulation3ภาษา320–1920px actual / direct/client navigation ภาพตรวจแล้ว save/edit mock ไม่ใช่liveauthDB/เครื่องจริง |

| P1-18 | ตรวจ components และรวมพฤติกรรมซ้ำ | DONE | D-035 local: audit37TSX+2helpersในCOMPONENT_AUDIT.md; modal3/metadata5/download2 sharedowners แยกimage/access/UTF8adapter+QRpassword/PDFcapacitydomain TypeScript/build/109unitAPIarchitectureผ่าน Browser40ผ่าน2skip+ตรวจชุดกระทบ14ผ่าน actualdirect/clientnavigation+ภาพเทียบคงดีไซน์ ไม่ปิดP1-07/08หรือliveDB/เครื่องจริง |

| P2-18 | ย้ายการกำหนดURLไปข้อมูลพื้นฐาน | DONE | D-036 local: ใช้QRURLSettingsEditorเดิมใต้ช่องเนื้อหา แสดงทันที คงStatic/Dynamic TypeScript/Browser18ผ่าน Chrome desktop/mobileemulationสามภาษา320–1920px direct/clientnavigation/save-edit mock/PDF ตรวจภาพbasic desktop/mobileแล้ว ไม่ใช่liveDB/เครื่องจริง |

| P1-19 | วิเคราะห์ตัวอย่างเนื้อหาประเภทเว็บไซต์ | DONE | วิเคราะห์เท่านั้น: ตรวจMobileContentPreviewกับD-018 เสนอdestination summary/เปิดเว็บจริง แยกinternalnameจากหน้าscanner และsnapshotแบบกดโหลดเป็นทางเลือก ยังไม่อนุมัติimplementation/ไม่มีUIเปลี่ยน |

| P1-20 | ตัวอย่างเว็บไซต์แสดงปลายทางจริง | DONE | D-037 local: domain/effective URL/เปิดแท็บใหม่ ไม่แสดงชื่อจัดการQR ใช้ validation เดิม รองรับ Dynamic ก่อนsave; TypeScript+Browser20เคสผ่าน (18เดิม+2ตรวจซ้ำหลังแก้test URL) Chrome desktop/mobileemulationสามภาษา320–1920px actualdirect/clientnavigation ตรวจภาพแล้ว; ไม่ใช่snapshot/liveDB/เครื่องจริง |

| P1-21 | กากบาทลบโลโก้และยืนยันก่อนลบ | DONE | D-038 local: X แดงมุมขวาบน hit area32px/paddingบน22pxตามfeedback ใช้LibraryDialogเดิม; TypeScript/Browser4ผ่าน+2ตรวจซ้ำactualclientnavigation desktop/mobileemulation3ภาษา320–1920px cancel/error/retry/busy/current-saved QR ภาพตรวจแล้ว; รอบลดช่องว่างตรวจซ้ำ2ผ่าน API/auth mock ไม่ใช่เครื่องจริง |

| P1-22 | รวมโลโก้ที่บันทึกต่อท้ายสำเร็จรูป | DONE | D-039 local: gridเดียว presetก่อน savedตามหลัง renderOptions/upload slots ใช้state/API/modalเดิม; TypeScript+architecture2+Browser10เคสผ่านรวมตรวจซ้ำ actualdirect/clientnavigation desktop/mobileemulation3ภาษา320–1920px PNG/SVG decode ภาพตรวจแล้ว |

| P2-19 | Google account_not_linked และทางเชื่อมบัญชี | DONE | local: พบerrorจริง3ครั้ง แสดงcallback errors3ภาษา/link-socialหลังsession/listAccounts server/GoogleButtonร่วม; TypeScript/build/unit10/browser8ผ่าน2skip รวมreal unauth endpoints401; account UI mock Googleconsentจริงยังรอผู้ใช้ในP2-01 ไม่ได้เชื่อมให้แล้ว |

| P2-20 | ตรวจบัญชีที่ผู้ใช้ระบุในฐานข้อมูลจริง | DONE | read-only transaction/parameterized email lookup; DB/Auth endpointเดียวกัน พบcredentialพร้อมpasswordที่ตั้งไว้ ไม่มีGoogle/emailยังไม่verified ไม่อ่านค่ารหัสผ่านหรือtoken ไม่แก้ข้อมูล ผลส่วนบุคคลตอบในchatไม่คัดลอกอีเมลลงdocs |

| P2-21 | Email Service กลางฝั่ง server | DONE | D-040 local: contract/use case + Gmail/SMTP adapter + disabled default, sender/field allowlist/TLS/safe errors; TypeScript/build/tests31ผ่าน รวม MIME จริงใน memory/architecture; Gmail delivery/Neon webhook/signup-recovery integration ยังไม่ทำ รายละเอียด EMAIL.md |

| P2-22 | ตั้งบัญชีผู้ส่ง Gmail | DONE | D-041 local: .env.localเก็บบัญชี/AppPasswordที่ผู้ใช้ให้ permission0600 คงค่าอื่น ตรวจreadEmailConfig ready/host/port/secretรูปแบบผ่าน ไม่แสดงsecret ไม่ต่อSMTPหรือส่งจริง บัญชีเดียวทุกenvironmentตามนโยบาย; cloud envยังไม่ได้สร้าง/ตั้ง |

| P2-23 | ทำ email-first signup/recovery และเชื่อม Email Service | DONE | D-042 local+authorized temporary tunnel: shared email→OTP→password/recovery, signed webhook→Gmail, durable send/request quotas+receipts, upstream session revocation; Unit/API160 TypeScript/buildผ่าน Browser12ผ่าน2skip Live4ผ่าน desktop/mobileemulation รวมบัญชีเก่าไม่verified/userID/QRคงเดิม/revoke/OTP reuse/login/logout เปิดdev-authและlocal3000แล้ว cleanup testbranch/env/3100แล้ว; Googleconsentจริงและproduction HTTPS ยังอยู่P2-01/preproduction ไม่อ้างครบ |

| P2-24 | ล้างบัญชีเพื่อเริ่มทดสอบใหม่ | DONE | D-043: ยืนยันDB/Auth endpointตรงdev-auth แล้วลบผู้ใช้4บัญชีผ่านManaged Auth API ตรวจusers=0/sessions=0/accounts=0; QR1และโฟลเดอร์2ยังอยู่ ไม่แก้schema/config/main/local assets ไม่อ่านsecretหรือส่งเมลทดสอบ |

| P1-23 | ตรวจ QR เว็บไซต์ Techsurf ก่อนทดสอบร่วมกับผู้ใช้ | DONE | 4ธ.ค. ใช้URLที่ผู้ใช้เลือก https://techsurf-th.web.app/ บนactual Guest route HTTP200 Chrome desktop1440/mobileemulation390 ดาวน์โหลดPNG/SVGทั้งสองแบบรวม4ไฟล์แล้วdecodeURLตรง ไม่มีruntimeerror/แนวนอนล้น; ยังไม่ทดสอบmember save/Dynamic/กล้องจริงหรือเปิดปลายทางจริง ไม่มีappcode/DBเปลี่ยน |

# คิวอาร์โค้ดของฉัน — P2-02 / D-013

22 พฤศจิกายน 2026 · Asia/Bangkok

## วิธีใช้

เข้าสู่ระบบ → สร้าง QR → ตั้งชื่อและกด **บันทึก QR** → เปิด **คิวอาร์โค้ดของฉัน** ที่เมนูซ้าย ข้อมูลกับสี/กรอบ/ข้อความตกแต่งจะอยู่ในบัญชีและกลับมาได้เมื่อเปลี่ยนเครื่อง รายการที่สร้างหรือดาวน์โหลดก่อนมีระบบบันทึกจะไม่ปรากฏย้อนหลัง และไม่มีการบันทึกอัตโนมัติเมื่อกรอกฟอร์ม

หน้า `/my-qr` มีค้นหาชื่อ/หมายเหตุ/แท็ก, กรองประเภท/โฟลเดอร์/รายการโปรด, เรียงล่าสุด/เก่าสุด/ชื่อ และแบ่งหน้า10รายการ; บนจอแคบแสดงเป็นการ์ด เมนูจุดสามจุดเปิดด้านที่มีพื้นที่และเลื่อนภายในได้

| Action | พฤติกรรมจริง |
| --- | --- |
| ดาวน์โหลด | เลือก PNG/SVG, ตรวจ session และเจ้าของก่อนอ่าน config ล่าสุด แล้ว render ด้วย adapter เดียวกับหน้าสร้าง |
| แก้ไข | เปิดข้อมูลและดีไซน์เดิม ตั้งชื่อ/แก้ข้อมูลแล้วกดบันทึกการแก้ไข |
| เปลี่ยนประเภท QR | เปิดตัวเลือกประเภทข้อมูลใน editor (เว็บไซต์/ข้อความ/Wi-Fi ฯลฯ) ไม่ใช่แปลงเป็น Dynamic |
| พิมพ์ | หน้าพิมพ์ส่วนตัว ตรวจเจ้าของ โหลดภาพแล้วเปิด print dialog จากปุ่ม; print stylesheet ซ่อนปุ่มนำทาง |
| หมายเหตุ | plain text สูงสุด2,000ตัว แสดงใน dialogและค้นหาได้ ไม่แทรก HTML |
| แท็ก | ไม่เกิน10แท็ก แท็กละ32ตัว คั่นจุลภาค ลบค่าซ้ำ |
| ย้ายไปโฟลเดอร์ | เลือกโฟลเดอร์ของบัญชีหรือเอาออกจากโฟลเดอร์ สร้างโฟลเดอร์ผ่านปุ่มด้านบน |
| รายการโปรด | เพิ่ม/นำออกและกรองรายการ |
| ทำสำเนา | สร้าง ID ใหม่พร้อมข้อมูล/รูปแบบ/metadataเดิมและชื่อสำเนา |
| ลบ | ยืนยันใน dialogก่อนลบเฉพาะรายการของตน; ไม่ทำให้ไฟล์Static QRที่ดาวน์โหลดไปแล้วหมดอายุ |

ตั้งแต่23พ.ย. D-020 ประเภทลิงก์เปิด **Dynamic QR ในเครื่อง** ได้ตาม[QR_PROPERTIES](QR_PROPERTIES.md) เปลี่ยนปลายทางแล้วใช้ภาพเดิม พร้อมเวลา/รหัสผ่าน/scan limit; รายการStaticเดิมและข้อมูลตรงยังต้องใช้ภาพใหม่เมื่อแก้payload ไม่มีแดชบอร์ดanalyticsหรือแผนสมาชิกเสียเงินในงานนี้

## ข้อมูลและสถาปัตยกรรม

- `domain/qr-library.ts`: saved config ของประเภทที่เลือกเพียงประเภทเดียว, metadata/size/color/frame/payload validation และ revision; ไม่พึ่ง React/Next/SQL
- `application/qr-library.ts`: repository contract และ use cases แก้ไข/ทำสำเนา; dependenciesชี้เข้าหาdomain
- `infrastructure/library/repository.ts`: parameterized SQL ผ่าน `@neondatabase/serverless` ฝั่งserverเท่านั้น เลือกคอลัมน์จำเป็นและแบ่งหน้า; ไฟล์ภาพสร้างในbrowserไม่เก็บSVGที่ส่งจากผู้ใช้
- `migrations/001_qr_library.sql`: `saved_qr`, `qr_folders`, composite FK `(folder_id,owner_id)` ป้องกันย้ายข้ามบัญชี, owner indexes และตาราง `qr_migrations` เก็บchecksum
- `scripts/migrate.mjs` / `npm run db:migrate`: direct `DATABASE_URL_UNPOOLED` เท่านั้น และtransactionสำหรับmigration; ทดสอบบนbranchชั่วคราว `test-qr-library` แล้วนำไปใช้ `dev-auth` เดิม ลบbranchทดสอบแล้ว ไม่แตะmain/โปรเจกต์อื่น
- เก็บข้อมูลเมื่อกดบันทึกชัดเจนเท่านั้น รวมรหัสWi-FiหากเลือกบันทึกWi-Fi (มีข้อความแจ้งในฟอร์ม); ไม่มีauthpassword/tokenในconfig ไม่มีpayloadในlocalStorage/URL ไม่บันทึกข้อมูลประเภทอื่นที่ยังกรอกค้างไว้
- Secretsใช้ `.env.local` เดิมที่ignore ฝั่งserver ไม่มีการเปลี่ยนAuth URL/cookie secret หรือแผนบริการ
- ชื่อ120ตัว, โฟลเดอร์80ตัว; body16KiB; list10รายการ/หน้า สูงสุดpage100; ขีดจำกัดแอป1,000QR/50โฟลเดอร์ต่อบัญชี ไม่ใช่แพ็กเกจเสียเงินหรือdistributed rate limit

## Authorization และความปลอดภัย

ทุก API ตรวจsessionฝั่งserverและผูก ownerจากsession ไม่รับownerจากclient; SELECT/UPDATE/DELETEใช้owner+id; PATCHตรวจversionเพื่อไม่เขียนทับข้อมูลเก่า (409) การไม่พบ/ไม่มีสิทธิ์ตอบ404เหมือนกัน; folderownershipตรวจทั้งapplicationและFK. `/api/library` ข้าม redirect middleware เพื่อให้handlerตอบ401 JSONเอง ไม่ใช่public data

คำขอเขียนตรวจ Origin เทียบกับprotocol+Hostจริงและปฏิเสธcross-site; ไม่เชื่อforwarded-host (Next dev proxyทำrequest.urlเป็นlocalhostแม้เปิด127.0.0.1). APIรับเฉพาะJSON, จำกัดstreamก่อนparse, ปฏิเสธunknown writable fields, คืนprivate/no-store และerrorทั่วไปไม่เผยSQL/credentials. หน้าedit/printตรวจownerอีกครั้ง

ใช้การตรวจสิทธิ์ในserver repository ไม่ใช่browser RLS; connectionroleยังเป็นroleฝั่งserverที่มีอยู่ ต้องทบทวนleast privilege/retention/การลบข้อมูลเมื่อปิดบัญชี/production origins/rate limitingก่อนdeployment. ปัจจุบันไม่มีหน้าลบบัญชีและไม่ได้อ้างว่าผ่านASVSทั้งหมด

## หลักฐานตรวจ

- `src/domain/qr-library.test.ts`: invalid/oversized metadata, URL/script/credentials, design, unknown fields, stale revision และไม่เก็บfieldจากประเภทอื่น
- `tests/library-live.spec.ts`: สองบัญชีจริง ตรวจreload/ทุกaction, PNGdecode, print CSS/dialog invocation, ข้ามบัญชีGET/PATCH/POSTduplicate/DELETE/edit/print, cross-accountfolder, CSRF, owner injection, invalidbody/size, staleversion, searchSQLliteral และbrowserstorage; ปิดtrace/credentials screenshots, cleanupทั้งรายการ/โฟลเดอร์/บัญชีในfinally
- ภาพ UI ใช้ข้อมูลตัวอย่างที่ไม่ใช่ของผู้ใช้และไม่มีอีเมล: `screenshots/my-qr-desktop.png`, `my-qr-mobile.png`, `my-qr-actions-desktop.png`, `my-qr-actions-mobile.png`
- ผลรวมรอบสุดท้ายอยู่ใน STATUS/WORKLOG; Chrome desktop/mobileemulationไม่แทน Safari หรืออุปกรณ์จริง การพิมพ์ทดสอบเรียกwindow.printกับCSS ไม่ใช่เครื่องพิมพ์จริง

## ASVS 5.0.0 — ขอบเขตตรวจเฉพาะ saved QR

อ้างอิงข้อกำหนดจาก [Authorization](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x17-V8-Authorization.md), [Encoding](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x10-V1-Encoding-and-Sanitization.md) และ [Web frontend](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x12-V3-Web-Frontend-Security.md) ฉบับtag5.0.0 ตรวจ22พ.ย.2026

| Requirement | ผลเฉพาะขอบเขตนี้ | หลักฐาน / ข้อจำกัด |
| --- | --- | --- |
| v5.0.0-8.1.1, 8.1.2 | PASS | เอกสารนี้กำหนดบัญชีownerเท่านั้น ทุกfieldยกเว้นowner/id/timestamps/versionแก้ได้ตามallowlist; versionใช้ตรวจความสด |
| v5.0.0-8.2.1, 8.2.2, 8.2.3, 8.3.1 | PASS | library-live สองบัญชี: ปฏิเสธanonymous, cross-ownerทุกaction/หน้าedit/print/โฟลเดอร์, owner injection; SQLผูกownerจากsession |
| v5.0.0-1.2.4 | PASS | ค่าuserทั้งหมดเป็นSQLparameters รวมsearch; sortมาจากallowlist; searchSQLliteralไม่เปิดรายการอื่น |
| v5.0.0-1.2.1, 3.2.2 | PASS (scoped) | React escapeชื่อ/แท็ก/หมายเหตุ; notescriptไม่ทำงาน ไม่มีuserSVG/innerHTML; QR rendererเดิมมีmarkupregression |
| v5.0.0-3.5.2, 3.5.3 | PASS (scoped) | Origin/HostและJSON-onlyทุกmutation, cross-origin403, GETไม่มีmutation; ไม่ตั้งCORSอนุญาตcross-origin |
| v5.0.0-8.3.2 | NOT_TESTED | Auth SDKยังcache session60วินาทีตามAUTH.md; ยังไม่อ้างrevocationทันที |
| v5.0.0-3.4.1, 3.4.3 | NOT_TESTED | localhost HTTP; production HSTS/CSPยังอยู่ในP1-07 ไม่ใช่ผลตรวจผ่านทั้งแอป |

ทบทวนTop10:2025เฉพาะความเสี่ยงaccess control/injection/misconfiguration: server ownership + fieldallowlist + parameterizedSQL + bounded input + safe text; distributed abuse controls, production hardeningและการตรวจASVSทั้งระบบยังค้าง ไม่ใช่การรับรองมาตรฐาน


## เพิ่มโฟลเดอร์จากหน้าสร้าง QR — D-021 / P2-12 (24 พฤศจิกายน 2026)

ในขั้นเนื้อหา → องค์ประกอบ → โฟลเดอร์ เลือก **＋ สร้างโฟลเดอร์** ใส่ชื่อแล้วสร้าง ระบบเลือกผลลัพธ์ให้ทันที แต่ยังต้องกดบันทึก QR เพื่อผูก QR เข้ากับโฟลเดอร์ การยกเลิก/สร้างไม่สำเร็จไม่ล้างชื่อหรือเนื้อหา QR; ปิดด้วย Escape/ยกเลิกได้และคืนโฟกัส ส่วนหน้าคิวอาร์โค้ดของฉันใช้ dialog เดียวกันและเลือกตัวกรองโฟลเดอร์ใหม่

เปิด **สร้างเป็นโฟลเดอร์ย่อย** แล้วเลือก **โฟลเดอร์หลัก**; ตัวเลือกแสดงเส้นทางหลัก / ย่อย ไม่เกิน5ระดับ รวม50โฟลเดอร์ต่อบัญชี ชื่อ80ตัวอักษร; สร้างชื่อเดิมในparentเดียวกันได้โฟลเดอร์เดิมกลับมา ชื่อเดียวกันต่างparentแยกกัน การกรองรายการเฉพาะโฟลเดอร์ที่เลือก ไม่รวมลูกเอง ยังไม่เพิ่มการเปลี่ยนชื่อ/ย้าย/ลบโฟลเดอร์

สถานะเปิดใช้: โค้ดและmigration003เตรียมในเครื่องแล้ว **ยังไม่ได้ใช้กับNeon dev-auth**; ถ้าฐานข้อมูลไม่มีparent_id ระบบรองรับrootเดิมและแจ้งว่าโฟลเดอร์ย่อยยังไม่พร้อมใช้ ไม่บังคับกรอกparent

### ขอบเขตโค้ดและข้อมูล

- Shared presentation: `components/folders/{folder-picker,folder-options,create-folder-dialog}` ใช้ Select/LibraryDialog/SettingsToggle เดิม; รับข้อมูลและcallbacks ไม่มีDB/auth ruleในcomponent
- Domain: `QRFolderInput`, `validateFolderInput`, `MAX_FOLDER_DEPTH`; application use case `createQRFolder` validateก่อนเรียก repository; GET/POST /api/library/folders รับownerจากsessionเท่านั้น
- Persistence: `folder-queries.ts` ใช้parameters, owner-scoped ancestors, advisory transaction lock ต่อownerและ ReadCommitted statement ถัดไปเพื่อคุมจำนวนพร้อมกัน; composite FKห้ามparentข้ามowner; ไม่มีAPI reparent จึงสร้างcycleผ่านAPIไม่ได้
- Migration003 transaction เพิ่มnullableparentกับFK/unique root/child โดยคงid/name/QRเดิม; partial index รองรับPostgreSQL14ในเครื่องด้วย [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- GET /folders ส่งเฉพาะโฟลเดอร์และcapability ไม่โหลดsavedQR/contentทั้งหมดเพื่อใช้dropdown; APIตั้งprivate,no-store มีsession/Origin/JSON/body16KiBตามเดิม ไม่มีsecret/dependencyใหม่

### การตรวจรับเฉพาะส่วนนี้

ผลอยู่ใน WORKLOG ล่าสุด แยก unit/API mock, SQLจริงในPostgreSQLชั่วคราว, browser mockAPI และ liveNeon ชัดเจน ไม่ใช้ผลmockแทนการยืนยันauthจริง

ตรวจซ้ำ SQL ในเครื่องได้ด้วย `nvm use` แล้ว `node --experimental-strip-types scripts/test-folder-db.mjs` ต้องมีinitdb/pg_ctl/psql สคริปต์สร้างฐานชั่วคราวฟังเฉพาะUnix socket ไม่โหลด.envหรือURLcloud และล้างเมื่อเสร็จ ครอบคลุมเก่า→ใหม่/ข้อมูลเดิม, root fallback, ชื่อซ้ำ/ต่างparent, Unicode/quote, parentไม่พบ/ต่างบัญชี, FK/selfparent, depth5 และconcurrent cap50

ASVS5.0.0 เฉพาะงานนี้: 8.2.1/8.2.2/8.3.1 ตรวจownerจากsessionด้วยAPI mockและสองownerจริงในlocalSQL; 1.2.4 parameterizedSQL/quote; 1.2.1/3.2.2 Reacttext; 3.5.2/3.5.3 cross-originและJSON-only ตรวจAPI tests ไม่ใช่การรับรองทั้งระบบหรือliveNeon ส่วน revocation/distributed abuse/CSP/HSTS/device matrix ยังอยู่ในP1-07/P1-06ตามเดิม

## 28 พฤศจิกายน 2026 — D-031 บันทึกจากดีไซน์และโลโก้

สมาชิกบันทึกจากปุ่มในแถบนำทางขั้นดีไซน์ แล้วไป/my-qr?lang=…&saved=UUID หน้ารายการแสดงสถานะ/เน้นรายการที่ตรงID ดาวน์โหลดและแก้ไขจากรายการตามเดิม POST/PATCHconfigรองรับlogo optionalและshape allowlist19แบบ; browserRenderer/sharedSavedRendererใช้configเดียวกันทั้งthumbnail/download/print/edit/copy รูปอัปโหลดเก็บPNGขนาดย่อในJSONBเดิม (serverreencodeและจำกัดbytes/pixels) เพิ่มbodylimitเฉพาะQRcreate/updateเป็น96KiB ส่วนfolder/duplicate/deleteคง16KiB ไม่เพิ่มmigration

โฟลเดอร์จัดจากหน้ารายการ สร้างใหม่เริ่มfolderId=null แก้ไขรายการเดิมคงfolderId การแสดงStatic/Dynamicในlistตามconfigจริง ปุ่มสร้างโฟลเดอร์คงenabledระหว่างrefreshหลังโหลดครั้งแรก เพื่อคืนkeyboardfocusหลังปิดdialogได้ ส่วนauthorization/ownership/version/CSRFบังคับserverเดิม

## 28 พฤศจิกายน 2026 — D-032 คลังโลโก้ของฉัน (local)

ในขั้นดีไซน์ → เพิ่มโลโก้: อัปโหลด PNG/JPG/JPEG สูงสุด 2 MiB, 16 ล้านพิกเซล และ 8192px ต่อด้าน แนะนำภาพใกล้สี่เหลี่ยมจัตุรัส รายละเอียดเรียบง่าย PNG โปร่งใส ย่อคงสัดส่วนลง96×96px; ไม่รับSVG/APNG/ภาพเคลื่อนไหว สมาชิกตั้งชื่อ1–80ตัวอักษร แล้วกด **เก็บโลโก้ไว้ใช้** เลือกซ้ำหรือลบจาก **โลโก้ของฉัน** ได้ การกดเก็บโลโก้แยกจากบันทึกQR การลบคลังไม่เปลี่ยนภาพในQRเดิมหรือภาพที่เลือกในฟอร์ม

GET/POST `/api/library/logos`, DELETE `/api/library/logos/[id]` ใช้sessionowner/CSRF/JSON/no-storeเดิม POSTจำกัด64KiB รับเฉพาะภาพย่อPNGที่serverdecode/reencodeอีกครั้ง ไม่เก็บต้นฉบับหรือEXIF คลังlocal filesystem `.local-data/logos/<sha256(owner)>` ไฟล์UUID/permission0600 ไดเรกทอรี0700 แยกโฟลเดอร์PDF/welcome จำกัด50รูปและภาพย่อรวม2MiBต่อบัญชี ใช้sharedassetstorageที่เพิ่มlist/removeและquotapolicyแบบoptional คงPDF/welcomequotaเดิม

ข้อมูลอยู่ข้ามการreloadและrestartเมื่อเก็บdirectoryเดิม แต่ยังไม่ใช่cloudstorage/distributeddeployment ต้องวางแผนdurablestorage/backup/retention/accountdeletionและdistributedquotaก่อนproduction โลโก้ในconfigQRเป็นsnapshotPNGไม่อ้างlibraryID จึงลบคลังได้อย่างอิสระ Guestอัปโหลดใช้กับQRและดาวน์โหลดได้ตามเดิม แต่คลังต้องเข้าสู่ระบบ

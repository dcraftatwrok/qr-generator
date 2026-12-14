# Code review QR Generator — 14 ธันวาคม 2026

QA-01 · Asia/Bangkok · ตรวจ snapshot ของไฟล์ใน workspace; `git status` แจ้งว่าไม่ใช่ Git repository จึงไม่สามารถเทียบ commit/diff หรือยืนยันประวัติการเปลี่ยนแปลงได้

**ผลประเมิน: มีพื้นฐานเหมาะสำหรับพัฒนาต่อในเครื่อง แต่ยังไม่ผ่านเกณฑ์พร้อมใช้งาน production และยังปิด P1-06/P1-07/P1-08 ไม่ได้** มีทั้งข้อผิดพลาดที่ทำซ้ำได้และช่องว่างด้าน security/architecture ไม่ใช้คะแนนรวมแทนหลักฐาน และไม่อ้าง ASVS compliance

ขอบเขต: อ่าน continuity และ companion Page, ตรวจ domain/application, API/auth/webhook, repository/authorization, Dynamic QR/PDF grants, local storage, shared UI และชุดทดสอบ รัน unit/API/architecture, TypeScript, browser smoke และ probes แยก ไม่แก้โค้ดแอป, dependency, secrets, ฐานข้อมูล หรือ cloud configuration ไม่ทำ live account tests หรือเปิด tunnel

## ข้อพบที่ควรแก้

### R-01 / QA-02 — P1: คำขอที่ถูกปฏิเสธยังเพิ่มไฟล์ได้ไม่จำกัด

ตำแหน่ง: `src/infrastructure/auth/request-limit.ts:19–25`; ทางเข้า `src/app/api/account/email/route.ts:16`

Limiter สร้างไฟล์ตาม email/minute และ email/hour ก่อนตรวจ global daily quota เมื่อโควตา 100 เต็ม คำขอสำหรับอีเมลใหม่ยังสร้างสองไฟล์แล้วค่อยคืน false ผู้เรียกที่ไม่ต้อง login จึงทำให้จำนวนไฟล์เพิ่มตามจำนวนอีเมลที่ส่งมาได้ แม้ทุกคำขอถูกปฏิเสธ เป็นช่องทางใช้ทรัพยากรเกินขอบเขตเมื่อ endpoint เข้าถึงได้ ไม่ใช่การส่งอีเมลเกินโควตา

หลักฐาน: เรียก adapter จริงกับ filesystem ชั่วคราวและเวลาเดียวกัน อนุญาต 100 รายการเกิด 300 ไฟล์ จากนั้นปฏิเสธ 10 รายการแต่ไฟล์เพิ่มเป็น 320 ล้าง directory ทดสอบหลังจบ ไม่ส่งอีเมลหรือยิง endpoint จริง

แนวแก้: จอง/ตรวจ global capacity ก่อนสร้าง state ตาม recipient และคงความเป็น atomic ภายใต้ concurrency; จำกัดจำนวน keys และอายุ state พร้อม admission limit ก่อนงาน filesystem แพง เพิ่ม negative test ว่าคำขอที่ถูกปฏิเสธไม่เพิ่ม state อย่างไร้ขอบเขต ผูกกับ ASVS v5.0.0-2.4.1

### R-02 / QA-03 — P2: Security headers ครอบคลุมบางเส้นทางเท่านั้น

ตำแหน่ง: `next.config.ts:7–13`, `src/proxy.ts:6`, `src/infrastructure/library/http.ts:5`

Next config ตั้ง headers เฉพาะ `/p/*`; `/r/*` ตั้ง CSP เอง ส่วนหน้าหลัก/login/register/account/my-qr ไม่มี global CSP หรือ frame-ancestors ในโค้ดของแอป และ JSON helper ของ library ตั้งเพียง Cache-Control การป้องกัน framing และข้อจำกัดการโหลด script/resource จึงไม่ครอบคลุมหน้าที่มีบัญชีและข้อมูลผู้ใช้

หลักฐาน: static review ของ config/proxy/layout/response helpers; รอบนี้ยังไม่ได้ยืนยัน response headers ทุกเส้นทางผ่าน production server และไม่ได้พิสูจน์ XSS หรือการโจมตีบัญชีสำเร็จ

แนวแก้: กำหนด policy กลางให้ครอบคลุมหน้าและ API ที่เกี่ยวข้อง แยกข้อจำกัดเฉพาะ download/redirect; ออกแบบ CSP ให้รองรับ Next scripts, QR blob/data images และ OAuth โดยอ่าน guide ของ Next รุ่นที่ติดตั้ง ตรวจ header จริงทั้ง direct load/client navigation และ production build ก่อนปิดงาน ผูกกับ ASVS v5.0.0-3.4.3, 3.4.4, 3.4.6 (L2); ไม่กล่าวว่ารายการนี้เป็นเกณฑ์ L1 ทั้งหมด

### R-03 / QA-04 — P2: หน้า PDF เปิดค้างแล้วดาวน์โหลดไม่ได้ และไม่มีทางกลับมายืนยันสิทธิ์

ตำแหน่ง: `src/app/r/[id]/route.ts:45`, `src/app/p/[id]/page.tsx:16`, `src/infrastructure/pdf/grants.ts:21`

อายุ grant 5 นาทีเป็น policy ที่บันทึกไว้และควรคงการตรวจสิทธิ์ แต่ลิงก์ดาวน์โหลดถูกสร้างเพียงตอน render หน้า หากอ่านเนื้อหา/เลือกเอกสารค้างเกิน 5 นาที การกดดาวน์โหลดคืน 403 พร้อมข้อความและไม่มีลิงก์กลับเข้า `/r/{id}`; รีโหลดหน้าเดิมด้วย page grant เก่าก็ได้ notFound ผู้ใช้จึงต้องย้อนหาลิงก์ QR เอง

หลักฐาน: render public PDF page และเรียก download route จริง โดย mock เฉพาะ repository/storage และใช้ตัว sign/verify HMAC จริงกับ key ทดสอบ ณ t=0 ดาวน์โหลด 200; t=301 วินาทีลิงก์เดิมตอบ 403 ไม่มี recovery link และ page reload ได้ NOT_FOUND ไม่ทดสอบกับไฟล์ผู้ใช้จริง

แนวแก้: แสดงสถานะหมดอายุและปุ่มกลับผ่าน entry guard เดิมเพื่อยืนยันสิทธิ์ใหม่ พร้อมรักษา document selection; กำหนดพฤติกรรม scan counter ในการกลับเข้าให้ชัด ไม่ต่ออายุ token อัตโนมัติโดยข้าม password/schedule/version/scan policy

### R-04 / QA-05 — P2: กฎภาษาทั่วไปทับกฎที่ตรงภูมิภาค

ตำแหน่ง: `src/domain/qr-properties.ts:73`

เมื่อ rules เรียง `en` ก่อน `en-US` และ browser ส่ง `en-US` ตัว filter จับทั้งสองแล้วเลือกตัวแรก จึงเปิด URL ของ `en` แม้มี URL เฉพาะ `en-US`; สลับลำดับ rules แล้วเปลี่ยนปลายทางทั้งที่ความต้องการภาษาของ browser เหมือนเดิม UI รับ language code ที่มีภูมิภาคได้จริง

หลักฐาน: ผ่าน `validateQRProperties` แล้วเรียก `destinationFor` จริง ข้อมูลเดียวกันให้ `/generic` เมื่อ `en` อยู่ก่อน และ `/us` เมื่อ `en-US` อยู่ก่อน ชุดทดสอบเดิมครอบคลุม base fallback แต่ไม่มี exact+base ซ้อนกัน

แนวแก้: เลือก exact match ก่อน base-language fallback ตามลำดับ Accept-Language ที่แยกน้ำหนักแล้ว เพิ่มกรณี en/en-US และ zh/zh-CN โดยไม่ขึ้นกับลำดับกฎที่บันทึก

## การประเมินมาตรฐานตามหลักการโครงการ

| ด้าน | หลักฐานที่ทำได้แล้ว | ส่วนที่ยังไม่ครบ |
| --- | --- | --- |
| Reuse | Select, SettingsSection, dialog hook, folder picker, image upload, shared validation และ renderer มีเจ้าของร่วมและมีผู้ใช้จริง | มีขั้นเตรียม create/update QR คล้ายกันใน repository; ทบทวนร่วมกับ application use cases โดยรักษาดีไซน์ D-016 |
| Clean Architecture | domain/application ไม่ import framework/vendor ตาม boundary tests; ports สำหรับ storage/auth/render/email มีจริง | repository ยังตัดสินกฎการคง Dynamic URL, ล็อก custom URL, สืบทอด password เมื่อ copy และเรียก asset ownership orchestration (`repository.ts:42–80`); create route เรียก adapter ตรง ควรย้าย orchestration/policy เข้าสู่ use case และใช้ ports โดยคง transaction/authorization ใน server ไม่มีเหตุผลให้ปิด P1-08 จาก import tests สองข้ออย่างเดียว |
| Security | server session refresh, owner-filtered SQL, parameterized queries, body limits, CSRF checks, allowlisted validation, signed webhook, password hashing, version/purpose-bound grants | R-01/R-02; ASVS checklist ราย requirement ยังไม่ครบ; production storage/retention/backup/distributed limits และ upload malware handling ยังเป็น backlog ตามเอกสาร |
| Tests | unit/API/architecture 160 ผ่าน; QR browser smoke มี PNG decode, invalid input, Unicode และ viewport checks | browser matrix ยังเป็น Chromium ทั้ง desktop/mobile emulation; ไม่ใช่ Safari/iOS/Android จริง; live Google callback/DB/cross-owner ไม่ได้ตรวจใหม่รอบนี้ |
| การดูแลโค้ด | TypeScript strict, pinned dependencies, lockfile และ continuity records มีจริง | หลายฟังก์ชัน/JSX/SQL ถูกอัดหลายคำสั่งในบรรทัดเดียวทำให้ review ยาก; package.json ไม่มี lint/format/check scripts และไม่พบ CI workflow ใน workspace; ไม่พบ Git repository ในตำแหน่งที่ตรวจ |

ขอบเขตที่บันทึกไว้แล้ว ไม่จัดเป็นบั๊กใหม่: password attempts จำกัด 10 ครั้งต่อ QR ต่อนาทีรวมสำเร็จตาม `QR_PROPERTIES.md:36` ซึ่งยังเสี่ยงผู้ใช้หลายคนชนโควตาและต้องทบทวนก่อน production; PDF ตรวจ signature/ขนาดเท่านั้น ไม่ใช่ malware scan; local filesystem ไม่มี lifecycle/cleanup ครบวงจร ทั้งหมดต้องมีเจ้าของงานก่อนเปิดบริการถาวร

## ผลตรวจวันที่ 14 ธันวาคม 2026

| รายการ | ผล |
| --- | --- |
| Node runtime | เริ่มต้น shell ใช้ 16.13.1 ทำให้ tests/typecheck เริ่มไม่ได้; รันใหม่ด้วย 22.23.2 ตาม `.nvmrc` โดยไม่เปลี่ยน default ของเครื่อง |
| `npm test` บน Node 22.23.2 | PASS: 41 files / 160 tests |
| `npm run typecheck` บน Node 22.23.2 | PASS |
| Review probes แยก | ทำซ้ำ R-01/R-03/R-04 ได้ครบ 3 กรณี; ผลผ่านหมายถึงยืนยันพฤติกรรมที่พบ ไม่ใช่แก้บั๊กแล้ว |
| `tests/qr.spec.ts` | 5 ผ่าน / 1 ล้มตอน `browserContext.close` ด้วย ENOSPC; ไม่ใช่หลักฐานว่า application assertion ล้ม; ไม่รายงาน 6 ผ่าน |
| Production build แบบแยก `.next-auth-test` | เริ่ม build แล้วไม่จบ; หยุดหลังพบปัญหาพื้นที่ดิสก์เพื่อไม่เพิ่มภาระเครื่อง ไม่ยืนยันว่า build ล้มจาก code หรือ ENOSPC โดยตรง |
| Disk ณ รอบตรวจ | เหลือประมาณ 766–773 MiB (df แสดง 100%); ไม่ลบไฟล์ผู้ใช้เพื่อคืนพื้นที่ ปัญหานี้ไม่ใช่ผลจาก limiter probe ซึ่งสร้างไฟล์เล็กใน temp และล้างแล้ว |
| Dependency audit | ยังไม่มีผลล่าสุด: sandbox ติดต่อ registry ไม่ได้; auto-review ปฏิเสธ escalation เพราะการส่งชื่อ/เวอร์ชัน dependencies ไป registry.npmjs.org ยังไม่ได้รับอนุญาตอย่างเจาะจง ส่งคำขออนุญาตแล้ว ห้ามอ้างผลเก่าเป็นผลตรวจวันนี้ |
| Live/เครื่องจริง | NOT_TESTED: live auth/DB, email delivery, Google consent, external redirect destinations, full E2E, Safari/Firefox/Edge/iOS/Android จริง, penetration test |

เก็บ probes และ JSON receipt ใน `.local-data/review-20261214/` (ignored) แยกจากชุดตรวจปกติ; ใช้ `.mts` เพื่อไม่เพิ่มไฟล์ทดลองเข้า tsconfig ของแอป ข้อมูลเป็นตัวอย่าง ไม่มี secrets/user data Browser artifacts อยู่ `browser/` ผล error context/trace ของเคส ENOSPC อาจไม่สมบูรณ์

คำสั่งทำซ้ำ probes: ใช้ Node จาก `.nvmrc` แล้ว `./node_modules/.bin/vitest run --config .local-data/review-20261214/vitest.config.mts`

## ลำดับงานถัดไป

1. QA-02 แก้ rejected-request storage growth และทดสอบ concurrency/negative cases
2. QA-03 ทำ security headers ร่วมกับ P1-07 พร้อมตรวจ routes จริง
3. QA-04/QA-05 แก้ PDF expiry recovery และ language specificity
4. เดิน P1-08 use cases/repository boundaries และจัด lint/format/version control/CI ตามขอบเขตที่ตกลง โดยไม่ refactor ดีไซน์
5. จัดพื้นที่ดิสก์ก่อนตรวจ production build/browser เคสที่ค้าง; dependency audit รอการอนุญาต QA-06; ปิด device/security acceptance ด้วยหลักฐานเพิ่มเติม

แหล่งเกณฑ์ที่อ่านวันที่ตรวจ: [OWASP ASVS 5.0.0](https://asvs.owasp.org/), [v5.0.0 V2 Validation and Business Logic](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x11-V2-Validation-and-Business-Logic.md), [v5.0.0 V3 Web Frontend Security](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x12-V3-Web-Frontend-Security.md), [OWASP Top 10:2025](https://top10.owasp.org/2025/) และ Next route-handler/CSP guides ใน `node_modules/next/dist/docs/` ของรุ่นที่ติดตั้ง

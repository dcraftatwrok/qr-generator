# Local development

เริ่ม Phase 1 บนเครื่องด้วย Next.js App Router, React, TypeScript, Tailwind CSS และ qr-code-styling ใช้ชื่อ UI ชั่วคราว QR Studio งานสร้าง QR ไม่ต้องมี Docker หรือฐานข้อมูล; งานบัญชีตาม D-008 เชื่อม Neon Auth จริงแล้วตาม AUTH.md

## Environment

- Node.js 22.23.2 ใน `.nvmrc`; โหลด nvm แล้ว `nvm use`
- npm และ `package-lock.json` สำหรับติดตั้งซ้ำด้วย `npm ci`
- `npm run dev` เปิดเว็บเฉพาะ loopback ที่ http://127.0.0.1:3000 พร้อม hot reload
- `.env.example` อธิบายว่า Phase 1 ไม่ใช้ secrets; `.env*` ถูก ignore ยกเว้นตัวอย่าง
- ข้อมูลแบบฟอร์มอยู่ในหน่วยความจำของหน้า ไม่มี localStorage หรือฐานข้อมูล รีเฟรชแล้วกลับค่าเริ่มต้น
- ไม่มีการเปลี่ยน Node default ของเครื่อง; ถ้าเปิด terminal ใหม่ให้ `nvm use` อีกครั้ง

## โค้ดและพฤติกรรมเริ่มต้น

อัปเดต 19 พฤศจิกายน 2026: สลับไทย/English/简体中文 ที่มุมขวาบน ข้อความ QR และค่าปรับแต่งคงเดิม ภาษาเริ่มต้นเป็นไทยและอยู่ใน memory เท่านั้น รีเฟรชแล้วกลับค่าเริ่มต้น ใช้ `src/i18n/messages.ts` เป็น typed dictionary; `src/lib/qr.ts` คืน error codes ให้ UI แปล จึงไม่ผูก validation กับภาษา

ฟอนต์ Noto Sans / Noto Sans Thai / Noto Sans SC มาจากแพ็กเกจ `@fontsource-variable` แบบ self-hosted ล็อกเวอร์ชันใน package-lock และใช้ OFL-1.1 (license อยู่ในแต่ละแพ็กเกจ) import CSS ใน root layout เพื่อให้ bundle WOFF2 และ unicode-range โหลดตามอักขระที่ใช้ ไม่โหลด Google Fonts จาก browser หรือระหว่าง build เมื่อ dependencies ติดตั้งแล้ว อ้างอิง [Fontsource variable fonts](https://fontsource.org/docs/getting-started/variable)

| ไฟล์ | หน้าที่ |
| --- | --- |
| src/app/page.tsx | หน้าแรก |
| src/components/qr-studio.tsx | ฟอร์ม ตัวอย่าง QR และดาวน์โหลด |
| src/lib/qr.ts | ตรวจข้อมูลและสร้าง payload |
| src/app/globals.css | responsive layout และรูปแบบ UI |
| src/lib/qr.test.ts | unit tests ของ payload |
| src/i18n/messages.ts | ข้อความ UI/errors/colors ไทย อังกฤษ และจีนตัวย่อ |
| tests/languages.spec.ts | สลับภาษา คงข้อมูล/design, decode PNG สามภาษา/emoji, local fonts และ viewport layout |
| tests/qr.spec.ts | ทดสอบ browser และถอดรหัส PNG ที่ดาวน์โหลด |

URL ต้องขึ้นต้น http:// หรือ https:// ไม่รับ whitespace หรือ credentials ใน URL แล้ว normalize ด้วย URL API ข้อความคงภาษาไทย emoji ช่องว่างและบรรทัดใหม่ จำกัด payload ที่ 800 UTF-8 bytes เพื่อให้ QR รุ่นแรกอ่านได้สะดวก ปุ่มดาวน์โหลดปิดระหว่างข้อมูลผิดหรือกำลัง render และตัดผลลัพธ์เก่าทิ้งเมื่อข้อมูลเปลี่ยน

QR ใช้พื้นขาว สีเข้มสำเร็จรูป 4 สีและเลือกสี QR เองผ่าน native color picker (เพิ่ม 22 พ.ย.) จุดเหลี่ยม/มน ขนาด 512/1024/2048 px พร้อมขอบขาวอย่างน้อย 4 โมดูลและ error correction M (ปรับตามจำนวนโมดูลจริงวันที่ 22 พฤศจิกายน) นี่เป็นชุดตัวเลือกเริ่มต้น ยังไม่มี upload โลโก้; สีที่เลือกเองไม่ได้รับประกันการสแกนทุกสี โดยเฉพาะสีใกล้พื้นขาว

qr-code-styling 1.9.2 bundle encoder ที่อ่านเฉพาะ low byte ของแต่ละตัวอักษร จึงใช้ `toQRByteString` แปลง UTF-8 bytes แล้วกำหนด Byte mode ก่อน render แยกจากข้อความเดิมในฟอร์ม ทดสอบถอดรหัส PNG จริงแล้วได้ภาษาไทยและ emoji ตรงต้นฉบับ ต้องทดสอบ adapter นี้ซ้ำเมื่ออัปเกรดไลบรารี

ภาพหน้าจอที่ตรวจแล้ว: [Desktop](screenshots/local-desktop.png) และ [Mobile](screenshots/local-mobile.png)

ภาพฟอนต์/ภาษาใหม่: [ไทย desktop](screenshots/studio-th-desktop.png), [อังกฤษ mobile](screenshots/studio-en-mobile.png), [จีน mobile](screenshots/studio-zh-CN-mobile.png) ตรวจด้วยสายตาแล้ว เก็บภาพอีกสามคู่ภาษา/viewport ในโฟลเดอร์เดียวกันด้วย ผลตรวจ 19 พฤศจิกายน: 15 unit tests, 8 browser tests, typecheck/build ผ่าน; viewport 320/390/768/1024/1440/1920 px ไม่ล้นแนวนอนใน Chrome ผลนี้ไม่แทน Safari/มือถือจริงหรือเกณฑ์ accessibility ครบชุด

## ตรวจงาน

รอบฟอนต์/สามภาษา 19 พฤศจิกายน 2026 ใช้ Google Chrome 157.0.8103.79 บน macOS 27.2.1 ทั้ง desktop และ mobile emulation; ยังไม่ใช่ Safari บน iPhone จริง

`npm test` ตรวจ payload/validation; `npm run typecheck` ตรวจ TypeScript; `npm run test:e2e` ใช้ Chrome desktop และ viewport มือถือ ตรวจ export PNG/SVG ข้อมูลผิด การ reset และถอดรหัส QR จาก PNG; `npm run build` ตรวจ production build

Playwright ใช้ Chrome ที่ติดตั้งในเครื่อง ไม่ใช้ข้อมูลโปรไฟล์ส่วนตัว มี trace เมื่อ fail และภาพหน้าจอใน `test-results/` หากย้ายไป CI ให้ติดตั้ง Chrome สำหรับ Playwright ก่อน E2E อาจใช้ dev server ที่รันอยู่แล้วบนพอร์ต 3000 จึงต้องให้เป็นแอปนี้; server ที่ test สร้างเองจะปิดหลังทดสอบ Next16แยก .next/dev จาก build; หลีกเลี่ยงการใช้portเดียวกันหลายserver และตรวจ local service หลังbuild

ยังต้องทดสอบสแกนด้วยมือถือจริง และ Safari/WebKit ก่อนตรวจรับ Phase 1 ทั้งหมด D-020เพิ่มDynamic QRสำหรับประเภทลิงก์ในเครื่องแล้วตามQR_PROPERTIES.md พร้อมmigration002และcounterสำหรับlimit ยังไม่มีแดชบอร์ดanalytics; loginจริงและsaveรายบัญชีตามAUTH.md/QR_LIBRARY.md

## Dependency audit

การติดตั้งวันที่ 18 พฤศจิกายน 2026 พบ advisory ของ picomatch ผ่านเครื่องมือทดสอบ Vitest/Vite (5 รายการ high ใน dependency chain เดียวกัน) registry ยังให้ picomatch 4.0.7 ซึ่งอยู่ใน affected range จึงไม่ force downgrade Vitest ตามข้อเสนออัตโนมัติ ติดตาม patch ก่อนเพิ่มงานรับ glob จากภายนอกหรือเผยแพร่ระบบ ผล audit เป็นข้อมูล ณ วันที่ตรวจ ต้องตรวจซ้ำเมื่ออัปเดต dependency

`npm audit --omit=dev` ตรวจซ้ำ 19 พฤศจิกายน 2026 หลังเพิ่มแพ็กเกจฟอนต์: production dependencies ไม่มี advisory ที่รายงาน (0 vulnerabilities); dev chain ด้านบนเป็นผลเดิมวันที่ 18 พฤศจิกายน ยังไม่ได้ audit dev ซ้ำในรอบฟอนต์


## กรอบธุรกิจและข้อความใต้ QR — 22 พฤศจิกายน 2026

P1-10 / D-007 เพิ่มส่วน Business Collection ใต้การปรับสี/จุด/ขนาด: ไม่มีกรอบ (ค่าเริ่มต้น), Minimal สีขาว, Signature กรมท่า–ทอง และ Boutique เขียวเข้ม พร้อมชื่อธุรกิจสูงสุด 28 Unicode code points และข้อความใต้ QR สูงสุด 40 code points สลับภาษาแล้วคงข้อความที่ผู้ใช้พิมพ์; ข้อความเริ่มต้นที่ยังไม่แก้แปลตามภาษา Reset คืนไม่มีกรอบและล้างชื่อธุรกิจ ไม่บันทึกข้อมูลถาวร

PNG/SVG ใช้ artwork เดียวกับ preview และรักษาขนาดไฟล์สี่เหลี่ยม 512/1024/2048 px; ข้อความตกแต่งไม่เปลี่ยน payload QR และไม่ควบคุมแถบข้อความในกล้องโทรศัพท์ กรอบและลาย QR เป็นเวกเตอร์ใน SVG แต่แถบข้อความเป็น PNG โปร่งใสฝังใน SVG เพื่อให้ฟอนต์ไทย/จีนเหมือนกันบนเครื่องอื่น โดยโหลด Noto แบบ local ก่อนวาด ไม่มี external image/font URL ใน artwork ข้อความใน SVG จึงไม่ใช่ตัวอักษรที่เลือกแก้ได้

โค้ดใหม่: `src/domain/qr-design.ts` จำกัด/normalize ข้อความและชนิดกรอบโดยไม่พึ่ง DOM; `src/application/qr-renderer.ts` เป็นสัญญา renderer; `src/infrastructure/qr-artwork.ts` จัดการ QR library, SVG, ฟอนต์, canvas และ export; `src/components/qr-design-picker.tsx` กับ `src/i18n/design-messages.ts` เป็น UI/คำแปล ยังต้องแยก payload validation และ UTF-8 adapter ใน `src/lib/qr.ts` ต่อใน P1-08

Renderer สร้าง QR ที่ขนาดพิกเซลจริงของพื้นที่ภายในกรอบ และคำนวณ modulePixels/quiet zone จากจำนวนโมดูล ป้องกันการลดจุดลงเหลือ 2 px ที่ทำให้ QR หนาแน่น จุดมนสีเขียวขนาด 512 อ่านไม่ผ่านในรอบตรวจแรก ใช้ `_qr.getModuleCount()` ของ qr-code-styling 1.9.2 ภายใน adapter เท่านั้น เป็นการพึ่ง vendor internal ที่ต้องทบทวนเมื่ออัปเกรด มี guard และ browser regression สำหรับการถอดรหัส กรณีข้อมูลหนาแน่น และทุกกรอบ

การทบทวนความปลอดภัยเฉพาะงาน: จำกัดความยาวข้อความ/ตัด control และ bidi override; ใช้ canvas วาด user text ไม่แทรกเป็น HTML/SVG markup; parse เฉพาะ SVG จาก QR renderer ของเรา; ใช้ data PNG ที่สร้างเอง ไม่รับ URL ภายนอกหรือ SVG upload; ยกเลิกผล render เก่าเมื่อแก้ไข/reset/เปลี่ยนภาษา; คง validation URL และปิดดาวน์โหลดเมื่อข้อมูลผิด ไม่มี dependency เพิ่มและไม่ได้ audit ซ้ำในรอบนี้ ผลเหล่านี้ไม่แทน checklist ASVS ทั้ง Phase ใน P1-07

ผลสุดท้าย 22 พฤศจิกายน 2026: Vitest 15 tests, Playwright 14 tests, typecheck และ production build ผ่าน ทดสอบ Google Chrome 157.0.8103.80 / macOS 27.2.1 ใน desktop และ mobile emulation; ถอดรหัส PNG/SVG ทั้งสามกรอบที่ 512/1024/2048 ตาม test matrix, เทียบ raster ของ SVG กับ PNG ตรงกัน, dense Unicode 790 ไบต์พร้อมจุดมนสีเขียวที่ 512 px, ป้อน markup/เกินความยาว, keyboard เลือกกรอบ, invalid URL, สลับสามภาษา/reset และ viewport 320/390/768/1024/1440/1920 px ผ่าน ไม่มี external HTTP request ใน flow ที่ตรวจ ภาพ business-desktop/mobile และ frame-minimal/signature/boutique ใน docs/screenshots ตรวจด้วยสายตาแล้ว ยังไม่แทน Safari หรือมือถือจริง ผู้ใช้รายงานกล้อง Redmi 14C ไม่ขึ้นแถบข้อความจาก QR ก่อนปรับกรอบ; ยังไม่ยืนยันสาเหตุหรือผลทดสอบซ้ำบนเครื่องนั้น


## หน้าเข้าสู่ระบบ — 22 พฤศจิกายน 2026

เปิด http://127.0.0.1:3000/login หรือ /register ใช้บัญชีจริงแล้วบน Neon project qr-generator / branch dev-auth ผ่าน .env.local (ignore, ห้ามส่งต่อ secrets) มี /account และออกจากระบบ Google ไปหน้าเลือกบัญชีจริง ผู้ใช้ต้องเลือกบัญชี/consent เอง รายละเอียดและข้อจำกัดใน [AUTH.md](AUTH.md)

ไม่มีข้อความระบบยังไม่เปิดบน UI แล้ว ถ้าเครื่องอื่นไม่มี config ปุ่ม submit/Google ยังคงปิด API คืน 503 และ /account redirect ไป /login ไม่สร้างบัญชีจำลอง

ทดสอบ live แบบ opt-in เท่านั้น (สร้างและลบบัญชีทดสอบบน branch ที่ระบุ):

```sh
QR_AUTH_LIVE_TEST=1 QR_AUTH_PROJECT_ID=orange-hill-17865623 QR_AUTH_BRANCH=dev-auth npm run test:e2e -- tests/auth-live.spec.ts
```

ต้องมี Neon CLI login เพื่อ cleanup บัญชีทดสอบ; ปิด trace/screenshot/video สำหรับ live tests เพื่อไม่บันทึก credentials/session ลง artifact ชุดปกติ `npm run test:e2e` ไม่สร้างบัญชีจริง


## บันทึกรายการ QR — 22 พฤศจิกายน 2026

ตั้ง `DATABASE_URL` ฝั่งserver และ `DATABASE_URL_UNPOOLED` สำหรับmigrationใน `.env.local` ของbranchเดียวกับAuth (เครื่องนี้มีอยู่แล้ว) รัน `npm run db:migrate` เพื่อสร้างตารางตามversion/checksum ไม่แก้migrationที่ใช้ไปแล้ว; ใช้branchแยกทดสอบก่อนเปลี่ยนschemaที่มีข้อมูลจริง

`/my-qr` เป็นหน้าส่วนตัว เข้าจากsidebar หลังสร้างQRให้ตั้งชื่อแล้วกดบันทึก ดู [วิธีใช้และขอบเขต](QR_LIBRARY.md)

```sh
QR_AUTH_LIVE_TEST=1 QR_AUTH_PROJECT_ID=orange-hill-17865623 QR_AUTH_BRANCH=dev-auth npm run test:e2e -- tests/library-live.spec.ts
```

ชุดนี้ต้องมีDB envที่ตรงกับproject/branchสำหรับcleanup และNeon CLI login สร้างสองบัญชีจำลองต่อbrowserproject ลบQR/โฟลเดอร์และบัญชีในfinally; ภาพUIมีเฉพาะรายการตัวอย่างไม่มีอีเมลหรือcredentials ไม่ใช้ข้อมูลผู้ใช้จริง


## Shared Select component — 23 พฤศจิกายน 2026

ช่องเลือกใหม่ให้ใช้ `Select` จาก `@/components/ui/select` โดยคง `<option>` และ native props (`id`, `name`, `value`, `onChange`, `disabled`, `required`, `aria-*`, `ref`) ตามบริบท ไม่เขียน `<select>` หรือกฎสี/ขอบ/ลูกศรใหม่ในแต่ละหน้า

- `variant="default"` (ค่าเริ่มต้น): ฟอร์ม เช่น Wi-Fi/โฟลเดอร์
- `variant="compact"`: toolbar และขนาด QR
- `variant="language"`: ตัวเลือกภาษาใน header

แก้ดีไซน์ใน `src/components/ui/select.css` ที่เดียว; ระยะลูกศร/ขนาด/ช่องว่างข้อความเป็นตัวแปร `--select-arrow-inset`, `--select-arrow-size`, `--select-arrow-gap` ส่วน `globals.css` คงเฉพาะ layout ของบริบท เช่น width/flex และ wrapper ไม่กำหนดดีไซน์ตัว select ซ้ำ `select.css` โหลดครั้งเดียวผ่าน root layout เพื่อให้สไตล์มีพร้อมทุกเส้นทาง; ส่วนพฤติกรรม/props กลางอยู่ใน `select.tsx` ซึ่งไม่รู้จักข้อมูล QR, locale หรือ auth

ยังเป็น native select เพื่อคง label/keyboard/touch semantics; forced-colors ใช้ลูกศรระบบ และไม่วาดลูกศร dropdown ให้ multiple/size listbox ไม่เพิ่ม dependency หรือส่งข้อมูลเพิ่ม

## 28 พฤศจิกายน 2026 — โลโก้และลาย QR (D-031)

เพิ่ม QRDecorationPicker ใช้ SettingsSection เดิม: โลโก้สำเร็จรูป12แบบ/ไม่มีโลโก้/อัปโหลดPNG JPEGไม่เกิน2MiBและ16MP (ด้านไม่เกิน8192px) แปลงภาพเป็นPNG96×96โดยคงสัดส่วนในbrowser เก็บconfig.logoแบบoptional ไม่เก็บชื่อ/EXIF/ต้นฉบับ และไม่ส่งรูปก่อนกดบันทึก Server sharp decode/reencodeอีกครั้ง จำกัดรูป96×96และdataURL52KiB; POST/PATCHรายการรับbodyสูงสุด96KiB ส่วนAPIอื่นคง16KiBเดิม ไม่มีschema/dependencyใหม่

ลาย19แบบ: square/rounded/extra-rounded/dots/classy/classy-rounded/horizontal/vertical/beveled/arrow/star/diamond/flower/clover/plus/rounded-plus/heart/sparkle/scattered ใช้allowlist domainร่วมsavedconfig/draft/renderer เลือกโลโก้หรือcustommoduleใช้H แทนM; รักษาfinder/timing/format/alignmentในcustomrender และquietzone4modules ไม่เปลี่ยนpayload กรอบ/ข้อความเดิมคงอยู่ Logoเป็นbitmapฝังSVG; module/frameเป็นvector ข้อมูลURLภายนอก/SVGอัปโหลดไม่รับ

Reuse/CleanArchitecture: กฎและชนิดอยู่domain, contractในapplication, geometrypresetในpresentationร่วมpicker/renderer, browserdecode+exportและserverimagepersistenceอยู่adapters; pipelineโลโก้GuestแยกจากPDF coverที่ต้องมีบัญชีและassetgrant เพราะมีtrust/lifecycleต่างกัน ใช้sharpเดิม ไม่copyAPI/storage การพิมพ์และดาวน์โหลดLibraryใช้renderSavedQRเจ้าของเดียว ไม่มีauth/schema/cloudเปลี่ยน

Security reviewตามASVS5.0.0 scoped1.2.1/3.2.2 allowlist/encoding และguardเดิม8.2.1/8.2.2/8.3.1,3.5.2/3.5.3; negativechecksไฟล์ปลอม/SVG/URL/เกินbytesหรือdimensions/metadata/serverbypassและrepositoryก่อนDB ทบทวนTop10injection/accesscontrol/resourceexhaustion ยังไม่อ้างASVScompliance และไม่ปิดP1-07/08 ผลทดสอบรอบสุดท้ายดูWORKLOG ไม่รันdependency auditใหม่เพราะไม่เปลี่ยนpackage/lock

ชุดbrowser testsของeditorหลังsave ใช้saveAndReopenนำทางไปcomponentLibraryจริงที่bundleเป็นfixtureนอกappผ่านVite(อยู่ในVitestdependencyเดิม) แล้วดาวน์โหลดPNG/ถอดรหัสและเปิดแก้ไข router/auth/APIจำลอง ไม่มีrouteข้ามauthในแอปจริง การตรวจactual / direct/clientnavigationแยกต่างหาก ไม่ถือว่าfixtureแทนliveauth/DB/Safari/เครื่องจริง

## D-032 — คลังโลโก้ (28 พฤศจิกายน 2026)

Local persistent adapter ใช้ `.local-data/logos` (อยู่ในgitignore) ใช้sharedAssetCollectionStorage/list/remove/quota lockภายในprocess; factoryใหม่ไม่เปลี่ยนAssetStorage contractเดิมและค่าquotaPDF/welcome Domainกำหนดชื่อ/limits, applicationกำหนดport/usecase, infraใช้sharp/filesystemและUIใช้libraryFetch ไม่มีdependencyหรือmigrationใหม่

ReviewตามbaselineASVS5.0.0เดิม: 8.2.1/8.2.2/8.3.1 sessionownerที่ทุกendpointและownerhashedpath; 3.5.2/3.5.3 origin/JSON-only; 1.2.1/3.2.2 allowlist/Reacttext ชื่อไม่อนุญาตpath/control/เกิน80, UUIDvalidated, boundedbody, reencodePNG96×96/stripmetadata/ไม่รับSVGหรือpresetเป็นupload, quota50/2MiB ทบทวนOWASPTop10 accesscontrol/injection/resourceexhaustion/errorhandlingด้วยnegativecases ไม่อ้างcomplianceทั้งระบบ ไม่auditdependenciesซ้ำเพราะไม่เพิ่มpackage ไม่มีcloudaccess

Tests: `npm test`; `npm run test:e2e -- tests/logo-library.spec.ts tests/qr-decoration.spec.ts tests/library-decoration.spec.ts` ใช้actualeditorrouteและlibrarypresentationfixtureกับmockAPI/auth ส่วนfilesystemเป็นtempdirectoryจริง แยกชัดจากliveauth/DB; ภาพlogo-library-desktop/mobileตรวจด้วยสายตาแล้ว ผลรอบสุดท้ายอยู่WORKLOG ข้อจำกัดเดิมP1-07/P1-08/browserอื่น/เครื่องจริงยังเปิด

# PDF และเทมเพลตหน้าเปิดเอกสาร

24 พฤศจิกายน 2026 · D-023 / P5-03 · รุ่นพัฒนาในเครื่อง

## ใช้งาน

เข้าสู่ระบบ → สร้าง QR ใหม่ → PDF → ตั้งชื่อ QR เลือกเทมเพลตและสี → ข้อมูลพื้นฐาน → อัปโหลด PDF หรือใช้ลิงก์ PDF → กรอกชื่อเอกสาร → ถัดไป → บันทึก QR → ดาวน์โหลด QR

- เทมเพลต 4 แบบ: คลาสสิก (folio), มินิมอล, สีเต็มพื้น, แยกส่วนหัว; สี 6 ชุด เปลี่ยนชื่อแบรนด์/คำอธิบาย/ข้อความปุ่มได้ มีไทย อังกฤษ จีน
- พรีวิวใช้หน้าเอกสารเดียวกับหน้าเปิดจริง เลื่อนในกรอบมือถือเพื่อดูส่วนล่างได้ ภาพปกเป็นกราฟิกเอกสาร ไม่ใช่การแสดงหน้าแรกจากเนื้อหา PDF
- QR ใหม่เป็น Dynamic เสมอ ต้องบันทึกเพื่อออกลิงก์ `/r/{id}` ก่อนดาวน์โหลด เปลี่ยนเอกสารหรือเทมเพลตแล้วบันทึกยังใช้ QR เดิม
- เปิดวันเผยแพร่/ตารางเวลา/รหัสผ่าน/จำนวนสแกนและเลือกโฟลเดอร์ได้ ใช้กฎเดิมร่วมกัน PDF รุ่นนี้ไม่มีปลายทางหลายภาษา/ประเทศหรือพารามิเตอร์ปลายทาง
- PDF รุ่นเก่าที่เก็บเฉพาะ URL ยังคงฟอร์มและการส่งต่อเดิม ไม่เปลี่ยนเป็นหน้าเอกสารโดยอัตโนมัติ

## การเก็บไฟล์และเส้นทางเปิด

`POST /api/library/pdf-assets` รับ raw PDF สูงสุด10MiB ตรวจsession/Origin/Content-Type และขนาดstreamก่อนเขียน ผู้ใช้เลือกไฟล์แล้วอัปโหลดทันที ชื่อไฟล์ไม่ถูกนำไปเป็นpath ตรวจheader `%PDF-x.x` และ trailer `%%EOF` ทั้งclient/server

เก็บไฟล์ `.local-data/pdf/{hash-owner}/{UUID}.pdf` และmetadataJSONนอกpublic พร้อมpermissions700/600; 50ไฟล์/100MiBต่อบัญชี มีqueueในprocessกันquotaแข่งกัน ไม่มีcloudstorage/dependency/migrationใหม่ ConfigPDFเก็บในJSONBเดิม และตรวจเจ้าของไฟล์/ชื่อ/ขนาดก่อนcreate/update ไม่รับownerจากbrowser

`/r/{id}` ตรวจเวลา/รหัสผ่าน/จองจำนวนสแกนแบบatomicก่อนออกgrantไป `/p/{id}`; หน้าเอกสารตรวจgrantที่ผูกกับpublicId/versionและpurposeอีกครั้ง การเปิดไฟล์อัปโหลดใช้grantแยกกลับ `/r/{id}?download=1` อ่านไฟล์ของownerที่ได้จากrepositoryเท่านั้น และไม่เพิ่มscanซ้ำ GrantลงนามHMACด้วยkeyเฉพาะเครื่อง อายุ5นาที เปลี่ยนversion/ลบQR/หมดช่วงเวลาแล้วใช้ไม่ได้ ไฟล์ตอบattachment พร้อมnosniff/no-store/sandbox หน้าเอกสารไม่มีreferrerและไม่ให้index; คนสแกนไม่ต้องlogin

ลิงก์PDFภายนอกไม่ถูกfetch/iframe/parserโดยserverหรือpreview กดปุ่มแล้วจึงเปิด URL ที่ผ่านhttp(s) validation; ระบบควบคุมเฉพาะการเข้าผ่านQR ไม่สามารถป้องกันการเปิดURLต้นฉบับภายนอกเองได้

## Reuse และ architecture

- `domain/pdf-page.ts` เป็นเจ้าของconfig/validation/signature ไม่ขึ้นกับReact/Next/storage
- `application/pdf-storage.ts` เป็นcontractและตรวจownership; filesystem/HMACอยู่infrastructure
- `PDFDocumentPage` และ`pdf-page.css` ร่วมthumbnail/phone/publicpage; `PDFContentEditor`/`PDFAppearanceEditor`ใช้SettingsSection/Selectกลาง ไม่เข้าถึงDB
- serverใช้validateConfig/repository/session/CSRF/redirectguardsเดิม; CSSimportผ่านrootlayoutและpublicrouteผ่านmiddlewareเข้าสู่grantguard ไม่มีpublicmountสำหรับไฟล์

## หลักฐานและข้อจำกัด

Unit/API66ผ่านทั้งโครงการ; TypeScriptและproductionbuildผ่าน ตรวจconfig/อักขระ/URLผิดชนิด/bodyเกิน/anonymous/CSRF/owner/metadata/path traversal/ไฟล์ปลอม/quotaแข่งขัน/HMACexpiry-version-purpose/password/scan/date/publicpageescaping และlegacyconfig ส่วนstorageทดสอบกับfilesystemชั่วคราวจริงและล้างหลังจบ

BrowserตรวจChrome158.0.8127.37บนmacOS desktop/mobile emulation: PDF6, member-flow8, content4, access6 ผ่านในชุดย่อย รวมสามภาษา/320–1920px/เลือก4template/สลับสีforest-terracotta/ไม่มีexternalfetch/บันทึกด้วยmockAPI/PNGถอดรหัสเป็นลิงก์Dynamic และpublicrouteไม่มีgrantตอบ404แทนlogin ตรวจภาพ `screenshots/pdf-*` แล้ว การทดสอบbrowserจำลองsession/API; ยังไม่ตรวจliveauth→DBsave→สแกนไฟล์จริงครบวงจรหรือหน้าeditของบัญชีจริงในรอบนี้

ASVS5.0.0 ขอบเขตเดิมในQR_LIBRARY: 8.2.1/8.2.2/8.3.1 owner/serverguard, 1.2.1/3.2.2 Reactescaping, 3.5.2/3.5.3 Origin/MIME ตรวจPASSเฉพาะunit/API/browsermockนี้; liveintegratedผลยังNOT_TESTED ไม่อ้างผ่านASVSทั้งระบบ ทบทวนTop10:accesscontrol/injection/resourceexhaustion; ไม่เพิ่มpackage ไม่รันdependencyauditซ้ำ P1-07/P1-08ยังเปิด

ยังไม่มีmalwarescan/fullPDFparser, ลบไฟล์/cleanupไฟล์ร่างหรือไฟล์แทนที่, backup/retention/accountdeletion, distributedquota/rate limiting หรือpublichosting. ขีดจำกัดเป็นมาตรการlocal ไม่ใช่แพ็กเกจขาย; ต้องกำหนดสิ่งเหล่านี้ก่อนproduction ไฟล์/ลิงก์127.0.0.1ใช้ได้บนเครื่องที่รันแอป ยังไม่ทดสอบSafari/Firefox/Edge/iOS/Androidเครื่องจริง/สแกนจากมือถือจริง ไม่แทนผลเครื่องจริงด้วยemulation

## คู่สี แบบอักษร และแถบนำทาง — 25 พฤศจิกายน 2026

ในลักษณะหน้าPDF ใต้ชุดสีมีช่องกำหนดสีหลัก/สีรองเอง กดสี่เหลี่ยมสีหรือพิมพ์HEX6หลักได้ เปิดแถวแบบอักษรเพื่อเลือกฟอนต์และสีหัวข้อ/ข้อความแยกกัน และเปิดการตั้งค่าแถบนำทางเพื่อเปลี่ยนสีพื้นส่วนหัว ชุดสีสำเร็จรูปล้างเฉพาะคู่สีที่กำหนดเอง; การเปลี่ยนเทมเพลตคงค่าที่ปรับไว้ ปุ่มคืนค่าลักษณะตามเทมเพลตล้างcustomทั้งหมด

ฟอนต์: ตามเทมเพลต, Noto Sans (ไฟล์localที่แอปมี), Arial, Georgia, Courier New (system fonts); ไทย/จีนใช้Noto Sansเมื่อฟอนต์นั้นไม่มีglyph ไม่ได้ติดตั้งLatoหรือเรียกGoogle Fontsเพิ่ม สีข้อความบนแถบนำทางเลือกสว่าง/เข้มอัตโนมัติตามพื้น ส่วนสีหัวข้อ/ข้อความเป็นค่าที่ผู้ใช้เลือก

`appearance`เป็นoptionalและvalidateแบบallowlist โดยdomain/pdf-page ผ่านvalidateConfigเดิม; HEXต้องครบ6หลัก/fontต้องเป็นIDที่กำหนด ไม่รับCSSหรือURL Canonical key orderคงการตรวจsavedCurrentหลังJSONBเปลี่ยนลำดับkey พรีวิว/thumbnail/publicpageใช้resolverและCSSเดียวกันในcomponents/pdf; ColorFieldใช้ร่วม5ช่องและSelectกลาง

ผลรอบนี้: Unit/API68 TypeScript/buildผ่าน; PDFbrowser8ผ่าน Chrome desktop/mobileemulation สามภาษา320–1920px รวมsave/สลับขั้น/preset/reset/ค่าHEXผิด/publicpageรับstylesที่บันทึกและlegacyไม่มีappearance; ชุดcustom2ผ่านซ้ำหลังปรับภาพscreenshotให้หยุดtransition ตรวจภาพpdf-appearance-*แล้ว ไม่มีliveauth/DB/editrouteจริง/Safari/เครื่องจริงหรือdeploymentรอบนี้ ASVS5.0.0 scoped1.2.1/3.2.2ทบทวนencoding+styleallowlist และguardเดิมไม่เปลี่ยน ไม่อ้างcompliance/ปิดP1-07/P1-08

## หน้าจอต้อนรับ — 25 พฤศจิกายน 2026

ใต้ลักษณะหน้าPDFมีการ์ดเนื้อหา → เปิด “แสดงหน้าจอต้อนรับ” → อัปโหลดรูป → เลือกเวลา2.5–10วินาที (ขั้น0.5) → ดูตัวอย่างหน้าต้อนรับในกรอบมือถือ → ถัดไปและบันทึก เปิดเป็นตัวเลือก ปิดไว้เมื่อเริ่มต้น ต้องมีรูปเมื่อเปิดใช้งาน เปลี่ยน/ลบรูปจากการตั้งค่าได้ การปิดสวิตช์คงรูปและเวลาไว้เผื่อเปิดอีกครั้ง

พรีวิว/หน้าจริงใช้WelcomeScreenเดียวกัน เมื่อครบเวลาอัตโนมัติหรือกดข้ามจะเห็นหน้าPDFเดิม รูปโหลดไม่สำเร็จจะข้ามไปเอกสาร มีnoscriptแสดงเอกสารแทน ไม่ปิดกั้นเนื้อหาหลังรหัสผ่านผ่านแล้ว เวลาเริ่มหลังcomponentพร้อมใช้งาน ไม่รอโหลดรูป; ไม่มีanimationบังคับ และปุ่มข้ามรับkeyboard/focusได้

ไฟล์PNG/JPEG/WebP5MiB/16ล้านพิกเซล ไม่รับSVG/GIF/animatedimages ตรวจmagic+decodeจริงด้วยsharp0.35.5 (เวอร์ชันที่Nextมีอยู่แล้ว ประกาศdirectdependency) แปลงWebPย่อ1600pxพร้อมล้างEXIFก่อนเก็บ `.local-data/welcome/{owner-hash}/{uuid}.webp` 50รูป/100MiBต่อบัญชี แยกquotaPDFเดิม ใช้AssetStorage/adapterfilesystemเดียวกับPDF ไม่bundleuploadsในbuild ไม่มีpublicdirectoryหรือremote-imagefetch

Upload/owner-previewที่`/api/library/welcome-assets`ใช้sessionและCSRF/MIME/bodylimitsเดิม Saveตรวจassetmetadata-ownerทั้งกรณีเปิด/ปิด หน้าสาธารณะ`/p/{id}`ออกgrantรูปแยกpurpose`welcome:{assetId}` แล้วอ่านผ่าน`/r/{id}?welcome=1&grant=...` ตรวจactive/version/HMACก่อนอ่านownerfile ไม่เพิ่มจำนวนscanซ้ำ ไม่ได้ทำให้ข้ามpasswordหรือวันเผยแพร่ได้

การลบรูปในฟอร์มเป็นการถอดจากหน้าต้อนรับ ยังไม่ลบไฟล์บนdiskทันที งานcleanupไฟล์ร่าง/ไฟล์แทนที่, retention/backup/accountdeletionและdistributedquotaยังอยู่ในbacklogเดียวกับPDF; ยังไม่ใช่cloudhostingหรือหลายPDF

ผลlocal: Unit/API78 TypeScript/buildผ่าน รวมimagevalidation/metadata stripping/pixel cap/owner/preview401-404/CSRF/grantpurpose/publicSSRและPDFstorageเดิม BrowserPDF8+welcome2ผ่าน Chrome desktop/mobileemulation 3ภาษา320–1920px ใช้mocksession/save/upload; welcome2รันซ้ำหลังแก้การเลื่อนpreviewและตรวจภาพwelcome-*แล้ว ทดสอบkeyboardslider/เปิดปิด/remove/skip/replay/clock9วินาทียังอยู่→10วินาทีเข้าPDF

`npm audit --omit=dev` รอบนี้0 vulnerabilities; มีpeerwarningเดิมของNeon oauth-provider/better-fetchระหว่างpackage-lock-only ไม่แก้authdependencyในงานนี้ ไม่อ้างauditเท่ากับASVS/ปลอดภัยทั้งหมด ASVS5.0.0 scoped8.2.1/8.2.2/8.3.1 ownership,3.5.2/3.5.3CSRF และ1.2.1/3.2.2renderingตามเกณฑ์เดิม; filedecode/limitsเป็นnegativechecksเพิ่มเติม ยังไม่ตรวจliveauth→DB→publicfileครบวงจร/editrouteจริง/noJSbrowserจริง/Safari/อุปกรณ์จริง

## รูปหน้าปกกำหนดเอง — 25 พฤศจิกายน 2026

ลักษณะหน้าPDF → ใต้เลือกเทมเพลตมี “รูปหน้าปก” → อัปโหลด PNG/JPG/WebP แทนภาพเอกสารด้านบน ทุกtemplate/thumbnail/phone/publicpageใช้รูปเดียวกัน เปลี่ยนได้และลบกลับเป็นillustrationเดิม แสดงรูปเต็มด้วยobject-fit:contain ไม่มีcropeditorหรือการยืดรูป ไม่กระทบสี/ฟอนต์/ข้อความ/ไฟล์PDF เลือกpreset/resetสีและฟอนต์ยังคงรูปที่อัปโหลดไว้

รูปหน้าปกอยู่ในหน้าเอกสารตลอด ส่วนรูปต้อนรับแสดงก่อนเข้าเอกสารตามเวลาที่ตั้ง แยกconfigและเลือกคนละรูปได้ ใช้ImageUploadFieldร่วมกัน (ในcomponents/images), imageMessages, domain/image-asset และapplication/assertImageOwned เป็นเจ้าของกฎร่วม ข้อจำกัด5MiB16MP/WebP1600px/ล้างmetadata/owner/50รูป100MiB/cleanupbacklogเดียวกันกับหน้าต้อนรับ เส้นทางimageAPI/storageเดิมยังใช้ชื่อwelcome-assetsเพื่อรักษาความเข้ากันได้ ไม่สร้างไฟล์สำเนาหรือpublicmountใหม่

Publiccoverออกgrantpurpose`cover:{assetId}`จาก/pที่ผ่านpagegrantแล้ว อ่านจาก/r?cover=1หลังactive/version/signature/ownercheckเดียวกับwelcome โดยแยกpurposeไม่ใช้tokenแทนกัน Configcoverรับเฉพาะid/name/sizeและเรียงkeycanonical ไม่รับURL/owner/CSS ข้อมูลเก่าไม่มีcoverคงภาพและtemplateเดิม

Unit/API81 TypeScript/buildผ่าน Browsercover2+PDF8+welcome2ผ่าน Chrome desktop/mobileemulation3ภาษา320–1920px ตรวจอัปโหลด/แทนที่/ลบ/4template/mocksave/ภาพเต็ม/no unintendedwelcome เปิดตรงและclientnavigationสร้างใหม่; ตรวจภาพpdf-cover-editor/preview-desktop/mobileแล้ว (ภาพตัวอย่างminimal) มีpublicSSR/grantnegative tests แต่ยังไม่ใช่liveauth/DB/editrouteจริง/publiccoverครบวงจร/Safariหรืออุปกรณ์จริง รอบนี้ไม่เพิ่มdependencyหรือรันauditซ้ำ ใช้ผลauditprod0รอบP5-05เป็นประวัติ ไม่อ้างASVScompliance

## ฟอนต์ไทยเพิ่มเติม — 25 พฤศจิกายน 2026

PDF → ลักษณะหน้า PDF → แบบอักษร เลือกฟอนต์หัวข้อและข้อความแยกกันได้ เพิ่ม Sarabun, Prompt, Kanit และ Anuphan พร้อมข้อความตัวอย่างไทย–อังกฤษใต้ช่องเลือก ตัวอย่างใช้ family resolver เดียวกับ thumbnail/phone/publicpage และระบุ lang กับ aria-describedby; ตัวเลือกเดิมและ reset ตามเทมเพลตยังอยู่ ไม่เปลี่ยนตัวอักษรในไฟล์ PDF ต้นฉบับ

ติดตั้ง @fontsource/sarabun, @fontsource/prompt, @fontsource/kanit และ @fontsource-variable/anuphan ทั้งหมดล็อก 5.3.0 / OFL-1.1; license อยู่ในแต่ละแพ็กเกจ ฟอนต์ static ใช้น้ำหนัก400/600/700/800 ตามน้ำหนักที่หน้าเดิมใช้อยู่ (ค่าระหว่างน้ำหนักใช้ตัวใกล้เคียง); Anuphan variable100–700 ใช้น้ำหนักสูงสุดที่มีเมื่อtemplateขอ800 ไม่ preload ฟอนต์ใหม่ CSS @font-face ใช้ unicode-range/font-display:swap โดย browser โหลดเฉพาะ family/weight/subset ที่แสดง ไม่ส่งคำขอฟอนต์ไป Google หรือ CDN; Noto fallback เดิมรองรับอักษรอื่นรวมจีน

Shared owner: domain/pdf-page กำหนด font ID allowlist และ server validateConfig ใช้ร่วม; pdf-appearance จับคู่ ID→family ที่เชื่อถือได้; pdf-fonts.css ประกาศ fontfaceในroot layoutให้ทั้ง direct load/client navigation/public page ใช้ได้ ไม่มี user CSS/URL/remote font injection ไม่มี schema/cloud/auth/storage เปลี่ยน

ตรวจผ่าน: Unit/API85 TypeScript/build และPDFbrowser10บนChrome desktop/mobileemulation3ภาษา320–1920px ฟอนต์จริงมีloadedทั้งThai/Latin subsets ไม่โหลดก่อนเลือกและไม่โหลดfamilyอื่นเมื่อเลือกPrompt ไม่มีexternalfontrequests รวมsave mock/reset/alltemplate/directload/clientnavigation ภาพpdf-fonts-*ตรวจแล้ว npm audit --omit=dev 0vulnerabilities มีpeerwarningเดิมNeonauth ไม่มีliveDB/editrouteจริง/publicend-toend/Safari/เครื่องจริง ASVS5.0.0 scoped1.2.1/3.2.2 encoding+fontallowlistตามเดิม ไม่อ้างcompliance

## เอฟเฟกต์หน้าจอต้อนรับ — 25 พฤศจิกายน 2026

PDF → เนื้อหา → แสดงหน้าจอต้อนรับ → เอฟเฟกต์ มีไม่มี/Fade ค่าเดิมและรายการเก่าเป็นไม่มี Fadeทำให้รูปค่อยปรากฏ300msและหน้าต้อนรับจางออก300msก่อนหมดเวลา รวมอยู่ในช่วง2.5–10วินาทีเดิม เช่น2.5วินาทีเริ่มจางออกที่2.2และเข้าPDFเมื่อ2.5 ปุ่มข้ามทันที ดูตัวอย่างเล่นซ้ำและเปลี่ยนเวลา/effectเริ่มรอบใหม่ในpreview เมื่อprefers-reduced-motion:reduceปิดCSSanimationแต่ใช้deadlineเดิม รูปโหลดผิดพลาดเข้าPDFทันที

WelcomeScreenร่วมpreview/publicเป็นเจ้าของtimer/animation ไม่มีdependencyใหม่ ใช้timerแยกdeadlineจากCSSเพื่อไม่ติดค้างเพราะanimationendไม่เกิด/Reduced Motion และcleanupเมื่อunmount โหมดFadeวางPDFด้านหลังหน้าต้อนรับด้วยinert+aria-hidden+pointer-events:none ป้องกันfocus/คลิกก่อนจบ จัดกริดให้overlayปิดเต็มพื้นที่ หลังจบคืนfocusเมื่อผู้ใช้กำลังโฟกัสภายใน welcome มีnoscriptfallbackเดิม

เก็บwelcome.effect optional none/fade allowlist ผ่านdomainvalidateWelcomeScreen→validatePDFPage→validateConfigบนserver คงlegacyและcanonicalorder ไม่รับCSSจากclient ใช้Selectกลางและข้อความสามภาษา ไม่เปลี่ยนimageupload/grant/auth/DBschema/cloud

ผลตรวจ: Unit/API87 TypeScript/buildผ่าน PDFbrowser8และwelcome4ผ่านเป็นชุดย่อย Chrome desktop/mobileemulationสามภาษา320/375/390/768/1024/1440/1920px ตรวจtimer2199/2200/2499/2500ms opacityกึ่งกลางด้วยAnimation.currentTime รูปแบบnone/reducedmotion/replay/keyboardskip+focus/inert/image404/mocksave/legacy/directload/clientnavigation ภาพwelcome-fade-settings/previewdesktop/mobileตรวจแล้ว ASVS5.0.0 scoped1.2.1/3.2.2 effectallowlist/escaping; guardเดิมไม่เปลี่ยน ไม่รันauditซ้ำไม่มีdependencyใหม่ ไม่อ้างcompliance ยังไม่ตรวจliveDB/editrouteจริง/publicend-toend/noJSbrowserจริง/Safari/เครื่องจริง


## 25 พฤศจิกายน 2026 — ชุดเอกสารหลายไฟล์ (P5-10 / D-030)

เริ่มที่ PDF→เนื้อหา→เพิ่มหลายไฟล์ใน QR นี้ รักษาไฟล์และข้อมูลเดิมเมื่อแปลง เลือกหลายไฟล์พร้อมกันหรือเพิ่มURLรายรายการ แต่ละรายการมีชื่อ/คำอธิบาย/ข้อความปุ่ม/รูปปก/แสดงซ่อน จัดลำดับด้วยลากหรือปุ่มขึ้นลง เปลี่ยนไฟล์คงdocument ID ลบแล้วคืนรายการล่าสุดได้ก่อนบันทึก มีretryเฉพาะไฟล์ที่ล้มเหลว; pending uploads/ข้อมูลไม่ครบหยุดการไปขั้นบันทึก

เลือกหน้าแรกหน้ารวม/นำเสนอทีละเอกสาร ใช้PDFCollectionPageร่วมpreview/public และPDFDocumentPageเดิมสำหรับหน้าแนะนำ มีก่อนหน้า/ถัดไป/เอกสารทั้งหมด/ตัวนับ previewเลือกหน้าได้ ไม่เปลี่ยนหน้าอัตโนมัติ welcomeอยู่นอกตัวสลับเอกสารจึงไม่เล่นใหม่เมื่อเปลี่ยนหน้า ธีมฟอนต์และแบรนด์ร่วมชุด รูปปกชุดอยู่หน้ารวม รูปปกรายไฟล์อยู่หน้าแนะนำ ส่วนหน้าภายในPDFยังเปิดตามURLหรือดาวน์โหลดไฟล์เดิม ไม่ได้เพิ่มReader

DomainแยกPDFSinglePageกับPDFCollection schemaVersion2, documentsมีstableUUID/startView ค่าเก่าsourceเดียวอ่านและบันทึกต่อได้; canonicalservervalidationทุกdocumentรวมที่ซ่อน สูงสุด10เอกสารต้องมีอย่างน้อย1แสดง ไฟล์ละ10MiBรวม50MiBนับassetไม่ซ้ำ quotaบัญชีเดิมไม่เปลี่ยน ไม่มีSQLmigration/dependencyใหม่ ยังใช้JSONBเดิม

Reuse/architecture: PDFSourceEditor/PDFDocumentFieldsร่วมทั้งsingleและcollection, uploadPDFclientร่วมbulkและreplace, sharedSelect/ImageUploadFieldเดิม, domainไม่ขึ้นReact/DOM/vendor แอปassertPDFAssetsOwnedตรวจowner+metadataทุกPDF/cover/welcomeก่อนcreate/update ไม่เชื่อจำนวนbytesจากclientเพียงอย่างเดียว Publicกรองhiddenmetadataก่อนส่งbrowser, grantผูกversion/document/asset/purpose ดาวน์โหลดและรูปไม่reserveScanซ้ำ deeplink /r/{id}?doc={UUID}ผ่านpassword/country/date/scanตามเดิมแล้วไปหน้าเลือกไฟล์ ลิงก์ไฟล์5นาทีตามเดิมไม่ต่ออายุอัตโนมัติ

ผลตรวจ: Unit/API93 TypeScript/buildผ่าน และBrowser16ผ่าน (collection2+regression14) Chrome desktop/mobileemulation3ภาษา320/375/390/768/1024/1440/1920 รวมpartialfailure/retry/reorder/ซ่อน/คืน/replace/URL/หน้ารวมและนำเสนอ/POST+PATCHmock/ดาวน์โหลดPNGถอดได้QRURLเดิม/directloadและclientnavigation reset; ภาพpdf-collection-editor/list/detailตรวจแล้ว Unitตรวจlegacy/v2canonical/invalid/limits/hiddenonly/duplicateID/crossowner/metadata mismatch/membergrants/hiddenไม่serialize/passworddeepentry ส่วนgrantเวลา/versionเดิมมีชุดเดิม

ASVS5.0.0 scoped8.2.1/8.2.2/8.3.1 owner+grant,1.2.1/3.2.2 encoding/allowlist และTop10accesscontrol/injection/resourceexhaustionทบทวนจากขอบเขตunit/API/browsermock ไม่มีauditใหม่เพราะไม่เพิ่มdependency ไม่อ้างผ่านASVSทั้งระบบ P1-07/08ยังเปิด NOT_TESTED liveauth/DB/save/scan/fileจริง, publicbrowserBack/scroll/focusครบวงจร, dragจริง (ตรวจปุ่มขึ้นลง), Safari/Firefox/Edge/เครื่องจริง และnoJSจริง งานstorageproduction/malwarescan/cleanupไฟล์ร่างยังค้างเดิม ไม่มีcloud/deploy

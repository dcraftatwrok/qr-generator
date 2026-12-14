# การตั้งค่า QR และ Dynamic QR ในเครื่อง

24 พฤศจิกายน 2026 · D-020 · P2-07/P2-10

ผู้ใช้ยืนยันให้ทำทั้งpropertiesตามภาพและDynamic QRในเครื่อง ใช้Next.jsที่127.0.0.1:3000กับบัญชี/ฐานข้อมูลdev-authเดิม ไม่มีdeployment การซื้อโดเมน หรือบริการภูมิศาสตร์ภายนอก

## วิธีใช้

เลือกประเภทลิงก์ → ตั้งชื่อและกรอกURL → ตั้งค่าใน4หมวด → ดีไซน์ → บันทึก → ดาวน์โหลด หลังบันทึกDynamic QRจะเข้ารหัสลิงก์ `/r/{publicId}` ซึ่งใช้ต่อได้เมื่อแก้ปลายทางแล้วบันทึกใหม่

เปิดDynamicได้ในองค์ประกอบ→โดเมน หรือเปิดอัตโนมัติเมื่อตั้งเงื่อนไขที่ต้องตรวจตอนเปิดQR ตัวเลือกโฟลเดอร์และพารามิเตอร์URLอย่างเดียวใช้กับStaticได้ด้วย หน้าGuestยังเป็นStaticเดิม ส่วนWi-Fi/vCard/ข้อความและข้อมูลที่ไม่ใช่ลิงก์ยังเข้ารหัสข้อมูลโดยตรง ตัวควบคุมตอนเปิดลิงก์จึงไม่เปิดใช้กับประเภทเหล่านี้

ก่อนบันทึกDynamicใหม่ไม่แสดงQRปลายทางโดยตรงและไม่ให้ดาวน์โหลด เพื่อไม่ให้ข้ามการป้องกันด้วยรหัสผ่านหรือเงื่อนไขที่ตั้ง เมื่อแก้รายการDynamicเดิมให้บันทึกก่อนดาวน์โหลดค่าล่าสุด QRที่ออกไปแล้วอ่านการตั้งค่าที่บันทึกล่าสุดเสมอ ลิงก์Dynamicที่ออกแล้วคงรูปแบบDynamic และเปลี่ยนประเภทได้เฉพาะประเภทลิงก์

## Properties ตามภาพ

| หมวด | ค่าและพฤติกรรม |
| --- | --- |
| การจัดตารางเวลา | เพิ่มoptionกำหนดวันที่ประกาศ (วัน+เวลา) ปิดเริ่มต้น ไม่บังคับวันสิ้นสุด ใช้validityร่วมกับสถิติ→กำหนดวันที่; เปิด/ปิดรายสัปดาห์, เขตเวลา, วันในสัปดาห์, เวลาเริ่ม–สิ้นสุดในวันเดียว; เริ่มรวมปลายช่วง สิ้นสุดไม่รวม; เช็กทุกครั้งที่เปิดลิงก์ ไม่ต้องมีcron |
| ข้อมูลพื้นฐาน | ฟอร์มตามประเภทเดิม, รองรับหลายภาษาพร้อมคู่รหัสภาษา/URL, รองรับหลายประเทศพร้อมคู่รหัสประเทศ/URL; URLหลักเป็นfallback |
| แก้ไขพารามิเตอร์ / การกำหนดค่า URL | ชื่อ–ค่าเช่นutm_source เพิ่ม/ลบได้ ใช้stateเดียวทั้งสองตำแหน่ง; encodeด้วยURLSearchParamsและตรวจpayloadสุดท้าย ไม่แก้ช่องURLหลัก |
| สถิติ→กำหนดวันที่ | เปิด/ปิด, วันเวลาเริ่มและสิ้นสุด; ใช้เขตเวลาของการตั้งค่า แสดงเขตเวลากำกับ; กำหนดเพียงต้นหรือท้ายได้ |
| สถิติ→ขีดจำกัดการสแกน | เปิด/ปิด, จำนวนเต็มบวกสูงสุด; นับการส่งต่อสำเร็จ ไม่ใช่จำนวนคนหรือการตรวจจับกล้องสแกนจริง |
| องค์ประกอบ→โฟลเดอร์ | โหลดโฟลเดอร์บัญชีจริง บันทึกfolderIdพร้อมQR ตรวจเจ้าของทั้งapplication/ฐานข้อมูล; เลือก/สร้างได้ในองค์ประกอบทั้ง Static/Dynamic และคิวอาร์โค้ดของฉัน ใช้ FolderPicker/CreateFolderDialog ร่วมกัน มีโหลด/ลองใหม่และไม่ล้าง folderId เมื่อโหลดผิดพลาด (D-034) |
| องค์ประกอบ→โดเมน | เลือกโดเมนเริ่มต้นหรือโดเมนที่serverกำหนด ในเครื่องนี้เป็น127.0.0.1:3000; ไม่รับhostnameอื่นจากclient |
| องค์ประกอบ→รหัสผ่าน | เปิด/ปิด, ตั้งใหม่8–128ตัว, แก้ไขโดยเว้นว่างคงรหัสเดิม; เก็บเฉพาะsalt+hashฝั่งserver ไม่ส่งhashกลับAPIหรือเก็บรหัสผ่านในconfig/browserstorage |

รายละเอียดช่องที่ภาพพับอยู่เป็นการตีความเพื่อทำรุ่นทดลอง: ตารางเวลาเป็นรอบรายสัปดาห์, กำหนดวันที่เป็นช่วงเปิดใช้งาน, การกำหนดค่าURLเป็นพารามิเตอร์ติดตาม ไม่ได้อ้างว่าเป็นรายละเอียดภายในของQRFYทุกข้อ

ตัวเลือก “กำหนดวันที่ประกาศ” ใช้ได้โดยไม่เปิดช่วงเวลารายสัปดาห์ เมื่อเปิดoptionจะเลือกเขตเวลาได้ (เริ่มต้น Asia/Bangkok) ต้องกรอกวันเริ่มหรือสิ้นสุดอย่างน้อยหนึ่งค่า และสิ้นสุดต้องหลังเริ่ม หากเปิดรายสัปดาห์ด้วยจะส่งต่อเฉพาะหลังวันประกาศและอยู่ในวัน/เวลาที่อนุญาต ปิดoptionแล้วค่าที่กรอกยังอยู่แต่ไม่บังคับช่วงวันที่; แก้จากสถิติหรือการจัดตารางเวลาเห็นค่าเดียวกัน

## การเปิดลิงก์

- เช็กวัน/เวลา ก่อนขอรหัสผ่านและส่งต่อ; นอกช่วงตอบ410
- หลายประเทศให้ผู้เปิดเลือกประเทศก่อน โดยไม่เรียกIP geolocation; ประเทศตรงกฎมีลำดับก่อนภาษา ภาษาเลือกจากAccept-Languageตามน้ำหนัก แล้วfallbackURLหลัก
- รหัสผิดตอบ403 ลองรหัสผ่านได้10ครั้งต่อQRใน1นาที (รวมครั้งสำเร็จ) เกินตอบ429 ขอบเขตนี้เป็นการจำกัดพื้นฐานสำหรับรุ่นlocal ไม่ใช่distributed abuse protectionครบระบบ
- เพิ่มscan_countแบบatomicเฉพาะก่อนตอบ302; คำขอที่ไม่ผ่านเงื่อนไข/รหัสผิด/หน้าขอรหัส/HEADไม่นับ เปิดพร้อมกันไม่เกินcap; versionguardป้องกันใช้snapshotเก่าหลังเจ้าของแก้รายการ คำขอชนกับการแก้ไขอาจต้องลองใหม่
- ไม่เก็บIP, user-agent, ประวัติเหตุการณ์รายคนหรือข้อมูลภูมิศาสตร์; ไม่มีแดชบอร์ดanalyticsหรือจำนวนunique scansในงานนี้
- ทำสำเนาออกpublicIdใหม่และcounterใหม่ คงpasswordhashฝั่งserver; ลบQRแล้วลบruntimeด้วยFK CASCADE และลิงก์เดิมตอบ404
- Public responseใช้no-store/no-referrer, HTMLescape และCSPจำกัดscript/frame/form; ไม่fetchเว็บไซต์ปลายทางหรือembedเว็บไซต์ในphone preview

`QR_PUBLIC_ORIGIN` เป็นค่าฝั่งserverสำหรับoriginที่ใช้งานจริง ค่าเริ่มต้นlocalไม่ต้องแก้env การเลือกcustom domainไม่ได้ทำDNS/SSLให้โดยอัตโนมัติ QRที่ชี้127.0.0.1ใช้ทดสอบบนเครื่องเดียวกัน ไม่ใช่ลิงก์สาธารณะสำหรับโทรศัพท์อื่น

## โครงสร้าง / security

- `domain/qr-properties.ts`: defaults, bounded validation, URLparameters, timezone/validityและdestination selection ไม่พึ่งReact/Next/SQL
- `domain/qr-library.ts`: ตรวจconfig/propertiesและเลือกpayloadสำหรับexport; ไม่รับredirectที่clientส่งเป็นแหล่งจริง
- `application/qr-redirect.ts`: repository contract/resolve policy; `infrastructure/library/redirect-repository.ts`: atomic counterและattempt limit
- `infrastructure/library/password.ts`: scrypt N=131072/r=8/p=1, random salt16bytes, timingSafeEqual; จำกัดงานhashพร้อมกัน2งานและqueue8ต่อprocess เพื่อจำกัดmemory; พารามิเตอร์อ้างอิง[OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- `infrastructure/library/repository.ts`: create/updateQRและruntimeในSQLstatementเดียว ตรวจowner/folder/versionเดิม ค่าทั้งหมดเป็นparameters; passwordไม่อยู่ในคอลัมน์configและไม่ออกprivateAPI
- `components/qr-validity-settings.tsx` ใช้ช่องวันเวลา/toggleร่วมระหว่างการจัดตารางเวลาและสถิติ ผ่านvariantsด้านข้อความ; ใช้QRProperties.validityเดิม ไม่เพิ่มschemaหรือruntime policyใหม่
- `components/ui/settings-section.tsx` เป็นaccordion/row/toggleร่วม; `qr-property-editor.tsx`ประกอบ4หมวด; Selectเดิมทุกช่อง ข้อความth/en/zh-CNในqr-property-messages
- `migrations/002_qr_runtime.sql`เพิ่มตารางเท่านั้น ทดสอบbranchชั่วคราวจากdev-authแล้วลบ นำมาใช้dev-authเดิม ไม่แก้mainหรือAuth env
- ใช้ASVS5.0.0เป็นฐานตามPLAN/QR_LIBRARY: owner/folder/version/CSRFและnegativeinputยังต้องผ่านregression; ทบทวนTop10ในส่วนbroken access control/injection/authentication และresource exhaustion ไม่อ้างการรับรองOWASPทั้งหมด
- Productionยังต้องกำหนดโดเมน/HTTPS, distributed throttling/anti-abuse, retention/account deletion, monitoring และsecurity headersของทั้งแอป; P1-07/P1-08/Googlecallbackยังเปิดอยู่

## หลักฐาน

Unit: qr-properties.test.ts ตรวจinputอันตราย/unknownfields/limits, timezoneและขอบช่วง, fallback, encodeparameters, redirect injection

E2E: properties-live.spec.tsใช้synthetic accountจริงและล้างข้อมูล/บัญชี ตรวจทุกหมวดsave/reload, PNGdecodeเป็นredirect, anonymous publicroute, รหัสผิด/ถูก, capแบบconcurrent, URLเดิมเปลี่ยนปลายทาง, language/country, วันและเวลา, custom domain rejection, protected copy, rate limit, no secretsในAPI, delete→404; ปิดtraceและsecret screenshots

ผลล่าสุด/สิ่งที่ยังไม่ตรวจอยู่ในSTATUS/WORKLOG Chrome desktop/mobileemulationไม่แทนSafari/เครื่องจริง


## การกำหนดค่า URL — 24 พฤศจิกายน 2026 (P2-14)

สถิติ→การกำหนดค่า URL มี Dynamic QR และสร้างอัตโนมัติ/URI ตามภาพ; ย้ายสวิตช์ Dynamic เดิมจากโดเมนมาที่นี่ ไม่เปลี่ยน default Static ของงานใหม่ ส่วนข้อมูลพื้นฐาน→แก้ไขพารามิเตอร์เป็นจุดเดียวสำหรับ query parameters ไม่แสดงซ้ำเป็น URL configuration

Auto ไม่รับ input/ไม่มี required error ระบบสร้าง /r/UUID เมื่อบันทึก Manual รับเฉพาะชื่อท้ายลิงก์ 3–64 ตัวอักษร a–z,0–9,- และไม่เริ่ม/จบด้วยขีดกลาง Prefix จาก QR_PUBLIC_ORIGIN ฝั่งserver readonly ไม่มีผู้ใช้แก้hostหรือpathได้; validateQRURL อยู่domain ใช้ทั้งUI/server ไม่มีคำขอตรวจว่าชื่อว่างทุกครั้งที่พิมพ์ ตรวจuniqueตอนwrite atomicและตอบurlTaken409

ลิงก์ที่ออกแล้วล็อกทั้งUI/repository เปลี่ยนปลายทางได้โดยรักษาลิงก์เดิม; duplicate ตั้งautoใหม่พร้อมคงpassword policy ใช้redirect runtimeเดิมร่วมpassword/schedule/country/scan limitและno-store ไม่มีเส้นทางลัดข้ามการป้องกัน

Migration004 คง UUID/password/counter เดิม เพิ่มทะเบียน qr_public_ids และtriggerจองชื่อในtransactionเดียวกับQR; registryไม่มีowner/contentและไม่ลบพร้อมQR เพื่อกันยึดชื่อเดิมหลังลบ Runtimeที่ลบจะ404 ผู้ใช้ไม่สามารถออกชื่อเดิมให้ปลายทางใหม่ได้ ต้องทบทวนretention/abuse/rate limitsต่อก่อนproduction

GET /api/library/url-settings ตรวจsessionและส่งเฉพาะcapability no-store; schemaเก่าหรืออ่านไม่สำเร็จปิดmanual ไม่ส่งSQL/connection/errorรายละเอียดไปclient ยังไม่ใช้migration004บนNeonหรือทดสอบliveauthในรอบนี้

Security/reuse: SettingsRow/SettingsToggle/QRPropertyEditorใช้ร่วมcreate/edit; domainvalidationไม่ผูกReact/DB; repositoryparameterizedSQLและowner/versionเดิม ป้องกันsuffix traversal/query/fragment/markup/control chars ใช้ASVS5.0.0ขอบเขต1.2.4,8.2.1/8.2.2/8.3.1,3.5.2/3.5.3ตามQR_LIBRARYด้วยlocalSQL/API mocks รวมCSRF/owner override; การตรวจจริงสองบัญชีบนNeonยังค้าง ไม่ปิดP1-07/P1-08หรืออ้างcertification


### ปรับความชัดเจน P2-15 (24 พฤศจิกายน)

UIล่าสุดแทนสวิตช์Dynamicด้วย “ใช้ QR เดิมเมื่อเปลี่ยนเว็บไซต์” หากpolicyบังคับหรือมีลิงก์แล้วไม่แสดงสวิตช์ที่เปลี่ยนไม่ได้ ไม่มีสวิตช์สร้างอัตโนมัติ/ช่องURIว่าง/placeholderแบบ /r/(สร้างให้อัตโนมัติ) อีกต่อไป Autoแสดง “ระบบจะสร้างลิงก์ QR ให้เมื่อบันทึก” พร้อมขั้นตอนถัดไป→บันทึก QR หลังsaveแสดงreadonly “ลิงก์ QR ของคุณ” ที่ได้รับจากserverจริง

Customซ่อนเมื่อcapabilityfalse/loading/error ไม่เสนอcontrolที่ยังใช้ไม่ได้ เมื่อพร้อมเลือกด้วยปุ่ม “ตั้งชื่อท้ายลิงก์เอง” และกลับautoได้ด้วย “ให้ระบบตั้งชื่อให้” โดยคงdraft; domain/server/ข้อจำกัดและmigration004ตามเดิม ไม่มีcloudoperationเพิ่มในรอบนี้ TypeScriptและURL/member-flow12ผ่าน actual / direct+clientnavigation Chrome desktop/mobileemulation รวมauto→mocksave→issuedURL, customnegative/duplicate/retry/lock, keyboard, th/en/zh-CN×320–1920px; ตรวจภาพurl-settings-simple-desktop/mobileแล้ว ไม่รันunit/build/liveDBซ้ำสำหรับpresentationนี้


## 29 พฤศจิกายน 2026 — D-036 ลิงก์ QR ในข้อมูลพื้นฐาน

ย้าย QRURLSettingsEditor จากสถิติไปข้อมูลพื้นฐานใต้ช่องเนื้อหา/ลิงก์ ก่อนแก้ไขพารามิเตอร์ แสดงสวิตช์ทันทีโดยไม่ต้องขยายแถวการกำหนดURL คงcomponent/props/validation/defaultStatic/requiredDynamic/capability/สถานะก่อนบันทึกและURLreadonlyหลังบันทึกเดิม PDFใช้ownerเดียวกัน ชนิดที่ไม่ใช่ลิงก์ไม่มีการตั้งค่าURL สถิติคงวันเวลาและscanlimit องค์ประกอบคงโฟลเดอร์และโดเมน/รหัสผ่านเมื่อDynamicตามผู้ใช้ยืนยัน

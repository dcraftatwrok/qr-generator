# การตรวจ component และขอบเขตสถาปัตยกรรม

29 พฤศจิกายน 2026 · D-035 / P1-18 · Asia/Bangkok

ตรวจไฟล์ component ทั้งหมดและhelperที่เกี่ยวข้องเพื่อรวมพฤติกรรมซ้ำ โดยคงหน้าตา ฟีเจอร์ และทางเดินผู้ใช้ตาม D-016/D-034 ผลนี้เป็นการทบทวนขอบเขตlocal ไม่ใช่การปิดงานตรวจรับทั้ง Phase หรือรับรอง OWASP

## เจ้าของร่วมหลังปรับ

| พฤติกรรม | เจ้าของ | ผู้ใช้งาน |
| --- | --- | --- |
| Modal เปิด/ปิด, initial focus, Tab, Escape, backdrop, scroll lock, restore focus | components/hooks/use-modal-dialog.ts | LibraryDialog, QRLoginGate, MobileDrawer; optionsสำหรับbusy/breakpoint/fallback ไม่มีstyleอยู่ในhook |
| ภาษา/title/descriptionของdocument | components/hooks/use-document-metadata.ts | Studio, Auth, Account, Library, Print |
| บันทึกBlobจากbrowser/ล้างobjectURL | infrastructure/browser/download.ts | Guest export และ library artwork adapter |
| HTTPอัปโหลดcover/welcomeและvalidateผลตอบกลับ | infrastructure/images/client.ts | ImageUploadField ทุกจุด; คงserver image normalization/ownershipเดิม |
| UI hintสิทธิ์สร้างQRสมาชิก | infrastructure/auth/access-client.ts | Studio; private APIยังต้องตรวจsessionเอง |
| กฎรหัสผ่านผู้เปิดQR | domain/qr-password.ts | Studio, property editor, server hashing/verification, public password input; แยกจากaccount/Wi-Fi |
| ความจุชุดPDF | domain/pdf-page.ts withinPDFCollectionCapacity | draftqueue/commit UI และvalidatePDFPageบนserver; readinessยังตรวจแยก |
| UTF8 byte adapterเฉพาะQRvendor | infrastructure/qr-encoding.ts | QRRenderer |
| สีQRสำเร็จรูป | presentation/qr-colors.ts | Studioและi18n; lib/qr.tsเหลือcompatibilityexports ไม่มีconsumerใหม่อ้างมัน |

## ผลราย component

| ไฟล์ใน src/components | ผลตรวจ/การจัดการ |
| --- | --- |
| `account-screen.tsx` | ใช้ metadata hook กลาง; คง account props ที่ server ส่งมา |
| `app-header.tsx` | ใช้ LanguagePicker/Link กลางอยู่แล้ว คง header ของ Guest |
| `auth-screen.tsx` | ใช้ metadata hook กลาง; credentials validator/domain และ AuthGateway adapter เดิม |
| `folders/create-folder-dialog.tsx` | ใช้dialog+validator+Selectร่วมstudio/libraryแล้ว; depthอ่านdomainconstant |
| `folders/folder-options.ts` | helperแสดงpath/sort/depth ป้องกันcycle; serverยังตรวจparent/ownershipเอง |
| `folders/folder-picker.tsx` | ownerเดียวสำหรับdropdown; ใช้SelectและfolderOptions |
| `images/image-upload-field.tsx` | ย้ายHTTP/request/errorcode/responsevalidationไปinfrastructure/images/client; componentถือinput/busy/cancel/ข้อความ |
| `language-picker.tsx` | ใช้ Select และ locale allowlist ร่วมทุกหน้าแล้ว |
| `library-dialog.tsx` | ย้าย lifecycle/focus/scroll lock ไป useModalDialog คงmarkup/class |
| `member-studio-flow.tsx` | รับslots/stateจากเจ้าของ; คงขั้นตอน/focusและ SettingsCard |
| `mobile-content-preview.tsx` | ใช้ PDFDocumentPage/PDFCollectionPage/WelcomeScreen เดียวกับpublic; D-037 เว็บไซต์รับ effective destination จาก studio ใช้ makePayload เดิมก่อนสร้างลิงก์ ไม่มีremote fetch/กฎ Dynamic ซ้ำ |
| `my-logo-library.tsx` | ใช้ LibraryDialog/HTTPadapter/logoName domain; คงgenerationป้องกันstale response; D-039 ส่งsaved tilesผ่านrenderOptionsร่วมpreset grid ไม่ทำstate/APIซ้ำ |
| `new-qr-link.tsx` | ใช้ร่วมกันแล้ว; document navigation ตั้งใจล้างงานเดิม ไม่แทนด้วยLinkอัตโนมัติ |
| `pdf/pdf-appearance-editor.tsx` | ใช้ColorField/Select/SettingsSection/ImageUploadField/PDFDocumentPageร่วม |
| `pdf/pdf-appearance.ts` | resolverสี/ฟอนต์ร่วมpreview/public; คงthresholdและpaletteที่ต่างจากQRframeตามดีไซน์ |
| `pdf/pdf-collection-editor.tsx` | รวมcapacityruleเข้าดomainใช้ร่วมserver; คงqueue/retry/drag/undoในpresentation ใช้PDFSourceEditor/DocumentFields/ImageUploadField |
| `pdf/pdf-collection-page.tsx` | ใช้PDFDocumentPageและdomain mappingร่วม; history/scroll/focusเป็นpresentation ไม่รวมกับstudio navigation |
| `pdf/pdf-content-editor.tsx` | legacy/collection compositionใช้source/fieldsเดียว; draftconversionไม่สร้างpersistenceเอง |
| `pdf/pdf-document-fields.tsx` | ชื่อ/คำอธิบาย/ปุ่มใช้ownerเดียวสำหรับsingle/collection |
| `pdf/pdf-document-page.tsx` | template/public/preview/collectionfooterใช้componentเดียว ไม่คัดลอกหน้าแต่ละtemplate |
| `pdf/pdf-source-editor.tsx` | single/collectionใช้uploadPDF adapterเดียว; คงdraftsourceและcancel |
| `qr-content-fields.tsx` | ฟอร์มหลายชนิดใช้ownerเดียว+Select; payloadvalidationอยู่domain |
| `qr-decoration-picker.tsx` | ใช้SettingsSection/MyLogoLibrary; D-039 ownerของgrid/presets/upload slotsร่วมguest/member; rasterเตรียมผ่านadapter ลายSVGจากpresentation |
| `qr-design-picker.tsx` | ใช้domain design text/limitsและframegeometryเดิม; color swatchesต่างหน้าที่จากColorFieldจึงคงดีไซน์ |
| `qr-library-screen.tsx` | ใช้metadata hook/download adapter/modalร่วม; APIผ่านlibraryFetch ไม่เข้าฐานข้อมูลจากbrowser |
| `qr-login-gate.tsx` | ใช้useModalDialogร่วม; queryชนิดจากallowlistและข้อความเดิม ไม่ใช้แทนserver authorization |
| `qr-print-screen.tsx` | ใช้metadata hookและSavedQRImageเดิมร่วมthumbnail; browser printเป็นpresentation |
| `qr-property-editor.tsx` | ใช้SettingsSection/Row/Toggle/Select/QRValiditySettings; รหัสผ่านอ้างpolicy domainร่วมserver |
| `qr-studio.tsx` | metadata/download/access adapters/sharedQRpassword/QRFolderListing; ย้ายUTF8และpaletteไปownerแยก คงcompositionและdraftstate |
| `qr-type-picker.tsx` | carousel/gridผ่านpropร่วม; keyboard/ResizeObserverเป็นpresentation ไม่รวมกับaction menu |
| `qr-url-settings.tsx` | ใช้domain slug validatorและSettingsToggleเดิม คงserver-issued URL readonly |
| `qr-validity-settings.tsx` | publication/validityใช้variantเดียวกันและvalueเดียวอยู่แล้ว |
| `saved-qr-image.tsx` | previewสำหรับlist/printร่วมกัน renderSavedQR adapter; objectURLผูกอายุcomponentต่างจากdownloadจึงไม่รวมcleanup |
| `ui/color-field.tsx` | เจ้าของHEX draft/native swatchร่วมPDF; inputvalidationเพื่อUX ไม่แทนserverallowlist |
| `ui/select.tsx` | dropdown ownerกลางพร้อมvariants; ไม่พบ native select อื่นในcomponents |
| `ui/settings-section.tsx` | SettingsCard/Section/Row/Toggleเจ้าของเดียว; ไม่รวมกฎdomain |
| `welcome/welcome-editor.tsx` | ใช้ImageUploadField/SettingsToggle/Select; constraintsอ่านconfigdomainเดิม |
| `welcome/welcome-screen.tsx` | preview/publicใช้ownerเดียว; timer/fade/inertไม่ใช่dialogจึงไม่รวมmodalhook |
| `workspace-shell.tsx` | drawerใช้useModalDialogร่วมและoptionsเฉพาะbreakpoint/fallbackfocus คงdesktop/mobilemarkup |

## Dependency และความปลอดภัย

- Domain/application ใช้ pure TypeScript และportsเดิม ไม่มีimportReact/Next/DB/vendor/browser-only UI ใช้domain validatorsและadaptersเพื่อประกอบงาน
- เพิ่ม `src/architecture/boundaries.test.ts`: ตรวจliteral import/export/dynamic import/requireของdomain/applicationให้ชี้เข้า และเดินlocal import graphจากcomponentsเพื่อจับserver-only/Node/DB/sharp/Nextserver ไม่ใช่AST/securityscannerเต็มรูปแบบ ไม่ครอบคลุมcomputed dynamic importsหรือtransitive sourceในแพ็กเกจภายนอก
- ไม่พบnative `<select>`นอกSelect ownerในcomponents และไม่มีSQL/repository importในcomponent graphที่ตรวจ กฎserver authorization/CSRF/bodylimits/normalizationยังคงอยู่
- ทบทวนASVS 5.0.0 ขอบเขต8.2.1/8.2.2 (authorization) และTop10 broken access control/injection/sensitive data: APItestsเดิมตรวจsessionowner/CSRF/invalidinput; image adapterไม่รับpathจากUIและvalidateassetresponse; UI hintsไม่ใช่สิทธิ์ ไม่มีเพิ่มsecret/storage/logging/networkdestination
- ไม่เปลี่ยนdependency/env/schema/cloud/deployment จึงไม่ได้รันdependency auditใหม่ ผลนี้ไม่ปิด P1-07/P1-08

## การตรวจผลและข้อจำกัด

- ตรวจ37ไฟล์TSXและhelperเดิม2ไฟล์ มีตารางครบทุกรายการ; ทบทวนdiffเทียบsnapshotก่อนแก้ ไม่มีCSS/layout/สี/templateเปลี่ยน
- TypeScriptและproductionbuildผ่าน Unit/API/architecture 109 testsผ่าน28files รวมimageadapter invalid/oversize/error/responsevalidation และQRpassword/PDFcapacity boundaries
- Browserชุดหลัก40ผ่าน2skip (unconfiguredauthไม่ตรงenvironment) 2.4m; หลังแยกaccess/UTF8/capacityเพิ่มเติม ตรวจaccess+QR+PDFcollection14ผ่าน49.3s ไม่ใช่54กรณีไม่ซ้ำกัน
- Chrome158.0.8127.37 desktop/mobile emulation สามภาษาและviewports320–1920pxตามชุดที่เกี่ยวข้อง รวมguestprompt/Tab/Escape/backdrop/focusreturn/busy dialog, foldercreate/retry/save-edit, logo save/delete, PNG/SVGdecode Unicode, PDFcover/welcome/collection, metadata/authnavigation
- actual `/` โหลดตรงและ `/login`→brand→`/` client navigationผ่าน; save/list/editใช้mockauth/APIและlibraryroutingfixture ไม่อ้างliveauthDBจากfixture
- ตรวจภาพactualstudio desktop/mobileและเทียบก่อนแก้: desktop1440×900ต่าง3pixelsจาก1296000; mobile390CSSpxมีscrolloffset4CSSpx (12imagepixels) เมื่อจัดตำแหน่งเท่ากันพื้นที่content x15..1154/y25..2449ไม่ต่าง จึงไม่อ้างว่าmobilefullimageเหมือนทุกpixel
- ไม่มีการตรวจrealdevice/Safari/Firefox/Edgeหรือliveaccount/printทั้งrouteในรอบนี้; Pagepreviewไม่มีtool

## งานค้างที่ไม่ใช่ผลสำเร็จจาก refactor

- P1-07: ASVS requirement matrixทั้งขอบเขต, threat model, reviewcontrolsและdependencyriskครบ ยังไม่เสร็จ
- P1-08: การทบทวนarchitectureฝั่งrepository/publicroutes/usecasesทั้งระบบยังต้องทำต่อ; boundarytestไม่ได้พิสูจน์กฎธุรกิจทุกข้อ
- P2-12/14: cloudmigration/subfolder/customslug gateเดิม; P2-13: folder503จริงยังไม่ทราบต้นเหตุ ไม่อ้างว่าrefactorนี้แก้แล้ว
- liveauth/DB/save-edit, account/print routeที่ต้องบัญชีจริง, Safari/Firefox/Edgeและเครื่องจริงยังไม่ได้ตรวจรอบนี้
- PDF productionstorage/cleanup/retention/backup/malwarescan/distributedquotaและpublichistoryครบวงจรยังตามPDF.md

P2-19 (29พ.ย.): auth/google-button.tsx เป็นpresentation ownerเดียวสำหรับlogin/registerและเชื่อมGoogleในaccount; provider error mappingอยู่infrastructure/auth/errors.ts ใช้serverpagesและHTTPadapterร่วมกัน AccountScreenไม่อ่านaccount/tokenหรือทำauthorizationเอง /account servercheckก่อนlistAccounts ส่งเพียงboolean/null; ข้อจำกัดliveGoogleตามAUTH.md

P2-21 (29พ.ย.): EmailService application contract เป็นownerกลางของการส่ง; domainตรวจmessage, infrastructureอ่านconfig/SMTP/servercomposition ไม่เข้ากราฟcomponentsหรือเปลี่ยนUI Senderและtransportoptionsเป็นserver-owned ไม่มีpublicsend API/การอ่านDB/token ไม่สร้างOTPเอง Tests31ผ่านรวมboundariesและrealMIMEในmemory TypeScript/buildผ่าน ข้อจำกัดliveSMTP/Neonwebhookและsecurity backlogในEMAIL.md

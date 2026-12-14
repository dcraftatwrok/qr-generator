# ระบบบัญชี QR Studio

P2-23 / D-042: เพิ่ม signup แบบ email → OTP → password และ recovery ผ่าน [Email Service กลาง](EMAIL.md) พร้อม signed webhook, durable limits/receipts และการเพิกถอน session เดิม ดู configuration และข้อจำกัด tunnel ชั่วคราวด้านล่าง

อัปเดต 30 พฤศจิกายน 2026 · Asia/Bangkok · P2-01 / D-008

## สถานะ

หน้า `/login`, `/register`, `/account` เชื่อม Managed Better Auth ผ่าน Neon SDK 0.8.2 จริงแล้ว ลบข้อความระบบยังไม่เปิดใช้งานตามคำขอผู้ใช้ สมัคร/เข้า/ออกและ session หลัง reload ผ่าน live tests แล้ว Google ไปหน้าเลือกบัญชีจริง; 29พ.ย.พบ callback error=account_not_linked ในlogจริง เพิ่มข้อความและทางเชื่อมตามP2-19ด้านล่าง ยังรอยืนยันการเชื่อม/consentจริง ไม่อ้างว่าครบGoogleflowจากredirectอย่างเดียว

หลัง auto-review ปฏิเสธครั้งแรก ผู้ใช้ยืนยันให้ทำจริง จึงสร้าง project `qr-generator` (`orange-hill-17865623`) ใน Digital craft แผน Free, AWS Singapore, compute 0.25 CU และ branch `dev-auth` (`br-broad-resonance-a1ln44c1`) สำเร็จ ไม่เปลี่ยนแผน ไม่ deploy เว็บไซต์ และไม่แตะ smart-assistants เดิม

- Auth เปิด email/password, signup และ Google shared provider สำหรับ development
- อนุญาต localhost และ trusted origin `http://127.0.0.1:3000` (origin นี้ต้องเพิ่มชัดเจน มิฉะนั้น signup คืน 403)
- P2-23 บังคับ email verification และ revoke sessions on reset แล้วใน dev-auth; signup/reset ผ่าน OTP + EmailService/Gmail signed webhook ที่เปิดให้ทดสอบผ่าน tunnel ชั่วคราว
- `.env.local` ignore และ permission 600 เก็บ URL/secrets ฝั่ง server; `.neon` ignore ระบุ project/branch; `neon.ts` มี auth: true

## โค้ดและข้อมูล

P2-04: เมื่อเข้าจากกล่องประเภทสมาชิก login/register กลับประเภทที่เลือกพร้อม draft guest/design ในแท็บเดิม ใช้ type allowlist ไม่รับ next URL ภายนอก; Google ตั้ง callbackเดียวกัน รายละเอียด [ACCESS.md](ACCESS.md)

- domain/auth.ts: validation email และความยาว password; ไม่พึ่ง React/DOM/vendor
- application/auth-gateway.ts: สัญญา sign-up/sign-in/Google/sign-out
- infrastructure/auth/client.ts: HTTP adapter แบบ same-origin `/api/auth` ไปยัง server SDK; แปลง provider errors เป็นรหัส UI ไม่แสดง error ดิบ ไม่ใช้ persistent session broadcast ของ browser SDK
- infrastructure/auth/server.ts: server-only config, cache cookie 60 วินาทีตามข้อกำหนด SDK (>0) แต่ authorization และ get-session บังคับ upstream checks, ปิด SDK logs เพื่อไม่พิมพ์รายละเอียด auth
- api/auth/[...path]/route.ts: SDK proxy พร้อม validation ฝั่ง server สำหรับ credential endpoints และจำกัด JSON 4096 bytes; routes อื่นใช้ validation/auth ของ provider; cross-origin credential POST ถูกปฏิเสธ 403 ใน live test
- proxy.ts: SDK middleware เมื่อมี env; public routes `/`, `/login`, `/register`, `/forgot-password`, `/api/account/email`, `/api/webhooks/neon-auth`, `/brand`; เมื่อไม่มี env โหลด UI ได้ แต่ `/account` ตรวจ session ฝั่ง server แล้ว redirect และ API คืน 503
- หน้าแรกเป็น dynamic เพื่ออ่าน session; ถ้า auth ล้มเหลวยังคงสร้าง QR ได้; QR payload ไม่ส่งให้ auth
- Client ไม่เก็บ auth password/session ใน localStorage/sessionStorage ไม่ใส่ credentials ลง URL ไม่มี password database ในแอป Secret และ Auth URL อยู่ฝั่ง server เท่านั้น

สมัครใหม่กำหนด 8–128 ตัวอักษร รองรับ passphrase/Unicode ไม่บังคับรูปแบบตัวพิมพ์หรือ symbols ไม่ trim password; login ยอมรับรหัสผ่านเดิมสั้นกว่า 8 เพื่อไม่ล็อกผู้ใช้เดิม ฟอร์มใช้ autocomplete=email/current-password/new-password พร้อมปุ่มแสดง/ซ่อนรหัสผ่าน เมื่อสลับหน้าไม่ส่ง password ไปหน้าถัดไป

## งานที่เหลือก่อนเผยแพร่

1. ผู้ใช้เลือกบัญชี/consent Google เอง แล้วตรวจกลับ `/account` และ session สำเร็จ
2. เพิ่ม account lifecycle/production abuse และ distributed rate limit; ผล OTP/reset/duplicate email และ session revocation รอบล่าสุดอยู่ใน STATUS/WORKLOG
3. ทบทวน ASVS 5.0.0 ที่เกี่ยวกับบัญชีและเพิ่มหลักฐานก่อนปิด P2-01 ไม่มีการรับรอง ASVS จากการรันทดสอบหรือ audit เพียงอย่างเดียว

Google shared credentials ใช้ได้เฉพาะ development ตามเอกสาร Neon; ก่อนเผยแพร่จริงต้องตั้ง OAuth credentials ของแอปเองและทบทวน SMTP/verification/production checklist. ยังไม่มี terms/privacy ที่ผู้ใช้ยืนยัน จึงไม่สร้างข้อความยอมรับสัญญาหรือลิงก์นโยบายที่ไม่มีเนื้อหาจริง

## หลักฐานและข้อจำกัด

วันที่ 22 พฤศจิกายน 2026: Vitest 18 tests, typecheck และ production build ผ่าน; live Playwright 4 tests ผ่านบน Chrome desktop/mobile emulation: สมัครจริง เข้า account รีโหลด session header สถานะ login ออกจากระบบ wrong password 401 และข้อความไทย เข้าซ้ำ anonymous account redirect validation password สั้น 400 oversized JSON 413 cross-origin 403 signed-out session null และ Google authorization redirect ไป accounts.google.com

ผลรอบแรกก่อน P2-05: Browser storage ว่างทั้ง localStorage/sessionStorage ขณะลงทะเบียนแล้วและหลัง logout; adapter ไม่เก็บ session/profile ลง storage ใช้ server SDK/cookies บัญชีทดสอบใช้ UUID/password สุ่มและลบตาม user ID ใน finally ปิด trace/screenshot/video ของ live tests ไม่บันทึก secret ลง artifact

ชุดปกติ Playwright 20 passed / 6 skipped (live opt-in 4 และไม่มี-config 2) ตรวจ UI/สามภาษา/viewport และ QR regression แยกจาก live tests; ชุด live ต้อง opt-in ตาม LOCAL_DEVELOPMENT.md การทดสอบไม่มี config ข้ามเมื่อมี backend แล้ว ผล fail-closed ก่อนเปิด backend ดู WORKLOG รอบก่อน

ยังไม่ตรวจ Google callback ด้วยบัญชีผู้ใช้, provider-side rate limit/email verification, Safari หรือมือถือจริง ไม่ถือ mobile emulation เป็นผลบนอุปกรณ์จริง

npm audit ทั้ง dev+production วันที่ 22 พ.ย. หลังติดตั้งรายงาน 0 vulnerabilities; มี peer warning จาก @better-auth/oauth-provider 1.7.27 ต้องการ @better-fetch/fetch 1.3.3 แต่ @neon/auth pin 1.3.2 ไม่ override SDK ; live email/session และ Google redirect ผ่านแล้ว แต่ยังไม่ครอบคลุม API ทุกตัว

## แหล่งอ้างอิง

- [Neon Next.js API quickstart](https://neon.com/docs/auth/quick-start/nextjs-api-only)
- [Neon production checklist](https://neon.com/docs/auth/production-checklist)
- [Google button branding](https://developers.google.com/identity/branding-guidelines) — logo จาก https://developers.google.com/static/identity/images/g-logo.png เก็บใน public/brand/google-g.png


## Layout สมาชิก — P2-05 / D-011

หน้าสร้าง QR และ /account ใช้ WorkspaceShell ร่วมกัน มีเมนูสร้าง QR ใหม่/บัญชีของฉัน/ออกจากระบบ ปุ่ม logout ย้ายจากการ์ดบัญชีมาอยู่ท้ายเมนู ใช้ browserAuth.signOut เดิม; หากผิดพลาดแสดงข้อความและให้ลองใหม่ ไม่พาผู้ใช้ออกจากหน้าก่อนยืนยันสำเร็จ

จอ >=1024px มี sidebar กว้าง 240px ย่อเหลือ80pxพร้อม tooltip; จอเล็กเปิด drawer จากปุ่มเมนู มี focus trap/Escape/backdrop/คืน focus และปิดเมื่อขยายจอเป็น desktop. เก็บเฉพาะ preference boolean ที่ localStorage `qr-studio.sidebar.collapsed` ไม่เก็บ session/profile/token รหัสผ่านหรือ payload เพิ่มเติม; เปลี่ยนสถานะเมนูไม่ remount ตัวสร้าง QR


P2-02 / D-013 เพิ่มเมนูคิวอาร์โค้ดของฉัน พร้อมserver owner checksของรายการ/โฟลเดอร์และหน้าedit/print; ข้ามบัญชีทดสอบด้วยสองบัญชีจริง แยกจากP2-01ที่ยังรอGooglecallback/productionauthhardening ดู [QR_LIBRARY.md](QR_LIBRARY.md). Browser storageยังเก็บเพียงsidebar preference/draftสำหรับกลับจากlogin รายการ QR อยู่ในฐานข้อมูลเมื่อกดบันทึกเท่านั้น


## P2-19 — Google กลับ login โดยไม่มีข้อความ

พบprovider error `account_not_linked` ในdevlogจริง3ครั้ง หมายถึงGoogleยังไม่เชื่อมกับบัญชีที่ตรงกันและไม่สามารถเชื่อมให้อัตโนมัติในflowนี้ ไม่ได้ตรวจหรือเปลี่ยนprovider configurationเพื่อสรุปนโยบายที่เป็นสาเหตุย่อย หน้าล็อกอินเดิมไม่ได้อ่านข้อความerror จึงดูเหมือนกลับมาเฉย ๆ

login/register/accountอ่านquery errorผ่านinfrastructure/auth/errors.tsซึ่งคืนAuthErrorแบบallowlist แสดงข้อความสามภาษาโดยไม่ส่งprovider text/tokenให้UI; signIn.socialมีerrorCallbackURLกลับlogin/registerพร้อมภาษาและtypeเดิม

วิธีแก้สำหรับผู้ใช้: เข้าเว็บด้วยอีเมลและรหัสผ่านเดิม→บัญชีของฉัน→เชื่อมบัญชี Google→เลือกGoogleที่ใช้อีเมลเดียวกัน หลังเชื่อมสำเร็จจึงลองออกและเข้าGoogleอีกครั้ง ปุ่มใช้AuthGateway/linkGoogle→same-origin POST /api/auth/link-social→SDK/providerซึ่งตรวจsession/CSRF/นโยบายlinkเอง; ไม่เปิดauto-link ไม่เปลี่ยนQR/user IDs GoogleButtonใช้ร่วมกับlogin/register

หน้าaccountตรวจserver sessionก่อนlistAccounts ส่งเพียงgoogleLinked:boolean|null ไม่ส่งprovideraccount/tokenให้client ถ้าอ่านสถานะไม่ได้ไม่แสดงว่าไม่เชื่อม ถ้ามีGoogleจริงจะแสดงสถานะเชื่อมแล้ว ไม่ใช้querysuccessเป็นหลักฐาน

ผลlocal: TypeScript/buildผ่าน Unit/domain/adapter/accountserver/architecture10ผ่าน Browser8ผ่าน2skip(unconfiguredไม่ตรงenv) actual login/register direct+clientnavigation/account presentationfixture สามภาษา320–1920px desktop/mobileemulation; real unauth list-accounts/link-social401 ไม่มีบัญชีจริงถูกเชื่อมหรือสร้างในรอบนี้ ไม่รันlivecredential/Googleconsent/มือถือจริง

อ้างอิง: [Better Auth account linking](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/concepts/users-accounts.mdx), [Neon OAuth](https://neon.com/docs/auth/guides/setup-oauth); ตรวจinstalled @neon/auth0.8.2และBetterAuth /link-social/list-accounts. ไม่ผ่อนcookie/CSRF/accountlinkingpolicy และไม่แก้cloudconfiguration


## P2-23 / D-042 — Email-first signup และ recovery (30 พฤศจิกายน 2026)

UI `/register` รับเฉพาะ email ก่อน แล้วแสดง OTP และ password/confirmation ตามลำดับ `/forgot-password` ใช้ `EmailAccountForm` เดียวกัน สามภาษา คงภาษา/ประเภท QR และ draft destination ฟอร์ม login ใช้ email/password fields ร่วมกัน การส่งซ้ำรอ 60 วินาที มีข้อความรหัสผิด/หมดอายุ/จำกัดครั้ง และเมื่อ password เปลี่ยนสำเร็จแต่ login ล้มเหลว ให้เข้าใหม่โดยไม่ submit OTP ที่ใช้แล้วซ้ำ

`application/email-account.ts` เป็นเจ้าของ flow ผ่าน provider/limiter contracts ไม่ import Next/React/vendor; Neon adapter สร้าง pending credential ด้วย random48bytes แล้วส่ง/check/reset forget-password OTP การตรวจรหัสในขั้นก่อนหน้าไม่ให้อำนาจตั้ง password: provider ต้องตรวจและ consume อีกครั้ง atomic กับ reset/revocation Account ที่ใช้ email ซ้ำไม่ถูกเปลี่ยน userID และมีข้อความแจ้งก่อนส่งว่าจะตั้ง password ใหม่ของบัญชีเดิม

Managed @neon/auth0.8.2 server SDK normalize INVALID_OTP/OTP_EXPIRED เป็น validation_failed จึง map เฉพาะข้อความ provider ที่รู้จักเป็น error enum ไม่แสดงข้อความดิบ; provider ยังส่ง email-verification ตอน signup ทั้งที่ send-on-signup=false ซึ่งเป็นคนละ OTP กับ reset ฟอร์มนี้ไม่ใช้รหัสแรก: signed webhook ถูก acknowledge โดยไม่ส่งเมลซ้ำเมื่อ AUTH_EMAIL_FLOW_ENABLED=true ถ้าอนาคตเพิ่ม standalone verification ต้องเลือก flow/นโยบายส่งให้สอดคล้อง ไม่ใช้โค้ดข้าม purpose

### เปิดใช้งาน

- Provider email/password: require_email_verification=true, send_verification_email_on_sign_up=false, send_verification_email_on_sign_in=false, revoke_sessions_on_password_reset=true, email_verification_method=otp (shared-provider ไม่ยอม link แม้มี webhook)
- ตั้ง send.otp webhook เป็น HTTPS ที่เข้าถึงได้ และให้ `/api/webhooks/neon-auth` ตรวจ JWKS/signature/timestamp จาก Auth branch เดียวกัน
- ตั้ง AUTH_EMAIL_FLOW_ENABLED=true และ AUTH_EMAIL_WEBHOOK_ENABLED=true ฝั่ง server เมื่อเงื่อนไขด้านบนพร้อม ห้ามเปิด flag จาก UI
- บัญชีเก่าที่ยังไม่ยืนยัน email ใช้ลืมรหัสผ่าน → OTP → ตั้ง password เพื่อยืนยันบัญชีเดิม; QR ไม่ถูกย้าย/ลบ บัญชี Google ไม่ถูกเชื่อมอัตโนมัติ

`getCurrentSession()` ตรวจ upstream ในหน้าและ API ที่ให้สิทธิ์ พร้อมบังคับ get-session proxy ไม่ใช้ cached cookie หลัง revoke SDK0.8.2 ต้องส่ง disableCookieCache เป็น string "true" แม้ public type เป็น boolean; compatibility อยู่ใน infrastructure และมี regression test

### ขอบเขตความปลอดภัย

API JSON4KiB/same-origin/validation server; webhook32KiB/signatureEd25519/JWKSจากconfigเท่านั้น/timestamp±5นาที/event ID-type binding/expiry; เก็บ receipt event hash+digest+สถานะโดยไม่เก็บ email/OTP เพื่อไม่ส่งซ้ำตอน retry หรือ SMTP timeout Rate limit ทั้งจุดขอรหัสและจุดส่งจริงแยกกัน เพื่อกันการเรียก provider โดยตรงข้าม API แอป ใช้ durable local filesystem HMAC recipient ต่อช่วงนาที/5ต่อชั่วโมง/100รวมต่อวัน ไม่ใช่ distributed production quota

Google consent จริง, Safari/Firefox/Edge/เครื่องจริง, inbox placement, distributed abuse/retention/production secret rotation และ ASVS ทั้งระดับยังไม่ปิด รายละเอียดผลรอบล่าสุดใน STATUS/WORKLOG

แหล่ง provider: [Email OTP](https://neon.com/docs/auth/guides/plugins/email-otp), [Password reset](https://neon.com/docs/auth/guides/password-reset), [Webhook signature/delivery](https://neon.com/docs/auth/guides/webhooks) และ installed SDK/Better Auth + branch OpenAPI


ผลตรวจ P2-23: Unit/API/architecture160 ผ่าน TypeScript/production buildผ่าน Browser12ผ่าน2skip(unconfigured) actual routes/direct+clientnavigation และภาพ3ภาษา320–1920px Chrome desktop/mobileemulation; live4ผ่านบน isolated Neon branch + Gmailจริง: signup/emailVerified, invalid/reusedOTP, confirmation, reset/oldpassword401, oldsession401และget-sessionnull, userID/QRคงเดิม, existingunverifiedบัญชีเดิม, logout/relogin/reload ไฟล์testcredential/testserver/branchล้างแล้ว dev-authเปิดpolicy+webhookและ.env.local flags เว็บหลัก smoke200/enabled/input400/unsigned401ผ่าน ยังรอผู้ใช้Googleconsentและยืนยันinboxจริง ไม่ใช้ผลemulationแทนอุปกรณ์จริง
